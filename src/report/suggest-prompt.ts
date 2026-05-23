import { getProviderRegistry } from "../llm/providers/index.js";
import { loadReportPrompt } from "./load-prompt.js";
import {
  MANIFEST_REPORT_SECTIONS,
  MANIFEST_SECTION_TITLES,
  type ManifestSectionId,
} from "./sections.js";

export interface PromptPatchSuggestion {
  reportSection: ManifestSectionId;
  reportSectionTitle: string;
  promptTarget: "chart_table_row" | "voice_do" | "voice_dont";
  /** Always from manifest.md — never from AI/gold output */
  currentText: string;
  /** New instruction text for that prompt location */
  suggestedText: string;
  rationale: string;
  confidence: "high" | "medium" | "low";
  /** One-line: what the AI did wrong in the report */
  aiMistake?: string;
  /** One-line: what Ta gold got right (intent, not copy) */
  goldIntent?: string;
}

export interface RejectedSuggestion {
  reportSection: ManifestSectionId;
  suggestedText: string;
  reason: string;
}

export interface SuggestPromptPatchResult {
  accepted: PromptPatchSuggestion[];
  rejected: RejectedSuggestion[];
}

export interface SuggestPromptPatchInput {
  comparison: Array<{
    id: ManifestSectionId;
    gold: string;
    ai: string;
  }>;
  rejectExamples?: string[];
  chartNotes?: Record<string, string | number>;
  maxSuggestions?: number;
}

interface LlmSuggestionResponse {
  suggestions: Array<{
    reportSection: string;
    promptTarget?: PromptPatchSuggestion["promptTarget"];
    suggestedText: string;
    rationale: string;
    confidence: "high" | "medium" | "low";
    aiMistake?: string;
    goldIntent?: string;
  }>;
}

const SECTION_TO_TABLE_LABEL: Record<ManifestSectionId, string> = {
  peak_hook: "**Peak hook**",
  potential_score: "**Potential score**",
  future_home: "**Future home**",
  keywords: "**Keywords**",
  partner_sketch: "**Partner sketch**",
  career_lifestyle: "**Career / lifestyle**",
  affirmation: "**Affirmation**",
  disadvantage_flip: "**Disadvantage → flip**",
  narrative: "**Narrative**",
  share_line: "**Share line**",
};

const INSTRUCTION_VERBS =
  /\b(list|pick|name|scan|read|use|state|compare|frame|add|never|do not|don't|must|should|require|avoid|if|when|open with|translate|derive|pick peak|identify)\b/i;

const REPORT_PROSE_PATTERNS = [
  /^(\*\*)?your (chart|peak|journey|life|partner|home)/i,
  /^at \d+ (years|you're)/i,
  /^imagine yourself/i,
  /^what year/i,
  /^currently at/i,
  /^in your (30s|40s|50s|60s)/i,
  /^take a moment/i,
  /^someone steady who/i,
];

/** Extract chart-table cell for a section from manifest.md */
export function extractChartTableCell(
  manifestContent: string,
  sectionId: ManifestSectionId,
): string | undefined {
  const label = SECTION_TO_TABLE_LABEL[sectionId];
  const rowMatch = manifestContent.match(
    new RegExp(
      `\\|\\s*${label.replace(/\*/g, "\\*")}\\s*\\|\\s*([^|]+)\\|`,
    ),
  );
  return rowMatch?.[1]?.trim();
}

function tokenSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((t) => t.length > 3),
  );
}

function overlapRatio(a: string, b: string): number {
  const sa = tokenSet(a);
  const sb = tokenSet(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let n = 0;
  for (const t of sa) {
    if (sb.has(t)) n++;
  }
  return n / Math.min(sa.size, sb.size);
}

export function validateSuggestedInstruction(
  suggestedText: string,
  gold: string,
  ai: string,
): { valid: boolean; reason?: string } {
  const text = suggestedText.trim();
  if (text.length < 40) {
    return { valid: false, reason: "Too short — write a full instruction rule, not a phrase." };
  }
  if (text.length > 900) {
    return { valid: false, reason: "Too long — table cell should be concise instructions." };
  }

  for (const pattern of REPORT_PROSE_PATTERNS) {
    if (pattern.test(text)) {
      return {
        valid: false,
        reason: "Looks like report prose (user-facing copy), not a prompt instruction.",
      };
    }
  }

  const goldOverlap = overlapRatio(text, gold);
  const aiOverlap = overlapRatio(text, ai);
  if (goldOverlap > 0.45) {
    return {
      valid: false,
      reason: `Too similar to Ta gold (${Math.round(goldOverlap * 100)}% word overlap) — suggest a rule, not copy gold.`,
    };
  }
  if (aiOverlap > 0.5) {
    return {
      valid: false,
      reason: `Too similar to AI output (${Math.round(aiOverlap * 100)}% overlap) — suggest a fix to manifest.md, not the bad report.`,
    };
  }

  if (!INSTRUCTION_VERBS.test(text)) {
    return {
      valid: false,
      reason: "Missing instruction language (use imperatives: List, Pick, Never, Do not, Must, etc.).",
    };
  }

  return { valid: true };
}

function rankGaps(
  comparison: SuggestPromptPatchInput["comparison"],
): SuggestPromptPatchInput["comparison"] {
  return [...comparison]
    .filter((row) => row.gold.trim() && row.ai.trim())
    .sort((a, b) => overlapRatio(a.gold, a.ai) - overlapRatio(b.gold, b.ai));
}

export async function suggestManifestPromptPatches(
  input: SuggestPromptPatchInput,
): Promise<SuggestPromptPatchResult> {
  const { content: manifestContent } = loadReportPrompt("manifest");
  const gaps = rankGaps(input.comparison);
  const max = input.maxSuggestions ?? 5;
  const topGaps = gaps.slice(0, max);

  if (!topGaps.length) {
    return { accepted: [], rejected: [] };
  }

  const gapBrief = topGaps.map((row) => {
    const currentRule =
      extractChartTableCell(manifestContent, row.id) ?? "(row not found)";
    return {
      id: row.id,
      title: MANIFEST_SECTION_TITLES[row.id],
      currentRule,
      gold: row.gold,
      ai: row.ai,
      overlap: Math.round(overlapRatio(row.gold, row.ai) * 100),
    };
  });

  const system = [
    "You write INSTRUCTION RULES for manifest.md — not manifestation report prose.",
    "",
    "The chart table cell tells the AI HOW to use BaZi data. It must:",
    "- Use imperatives (List, Pick, Name, Never, Do not, Must, State, Compare)",
    "- Reference chart fields (大运, favorability, location analysis, day master, useful god)",
    "- NEVER be copy-paste from Ta gold or AI report output",
    "- NEVER start with 'Your chart...' or 'At 28 you...' — that is user-facing report text",
    "",
    "Return ONLY valid JSON:",
    JSON.stringify(
      {
        suggestions: [
          {
            reportSection: "peak_hook",
            promptTarget: "chart_table_row",
            suggestedText:
              "List every 大运 period. Pick peak from strongest favorable period for day master. Do not use current 大运 as peak if unfavorable. Name peak age as midpoint of that period.",
            rationale: "why this instruction closes the gap",
            confidence: "high",
            aiMistake: "one line: what AI report did wrong",
            goldIntent: "one line: what Ta gold got right",
          },
        ],
      },
      null,
      2,
    ),
    "",
    "Rules:",
    "- One suggestion per reportSection listed in the user message",
    "- suggestedText replaces ONLY the chart table cell (instruction text)",
    "- Do NOT invert chart logic (never favorable→unfavorable)",
    "- Do NOT include markdown headers or table pipes",
  ].join("\n");

  const user = [
    "=== SECTIONS TO FIX (lowest gold/AI overlap first) ===",
    ...gapBrief.map(
      (g) =>
        [
          `### ${g.title} (${g.id}) · overlap ${g.overlap}%`,
          "",
          "CURRENT manifest.md chart table cell:",
          g.currentRule,
          "",
          "AI mistake (report output):",
          g.ai.slice(0, 400) + (g.ai.length > 400 ? "…" : ""),
          "",
          "Ta gold intent (do NOT copy verbatim):",
          g.gold.slice(0, 400) + (g.gold.length > 400 ? "…" : ""),
          "",
        ].join("\n"),
    ),
    "",
    "=== CHART NOTES ===",
    JSON.stringify(input.chartNotes ?? {}, null, 2),
    "",
    "Write improved INSTRUCTION rules for each section's chart table cell.",
  ].join("\n");

  const registry = getProviderRegistry();
  const { provider, model } = registry.resolveDefaults("openai");

  const result = await registry.complete({
    provider,
    model,
    maxTokens: 3072,
    chat: {
      system,
      messages: [{ role: "user", content: user }],
    },
  });

  let parsed: LlmSuggestionResponse;
  try {
    const cleaned = result.content
      .replace(/^```json\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    parsed = JSON.parse(cleaned) as LlmSuggestionResponse;
  } catch {
    throw new Error(
      `Prompt suggester returned invalid JSON:\n${result.content.slice(0, 800)}`,
    );
  }

  const accepted: PromptPatchSuggestion[] = [];
  const rejected: RejectedSuggestion[] = [];
  const gapById = new Map(topGaps.map((g) => [g.id, g]));

  for (const raw of parsed.suggestions ?? []) {
    const sectionId = raw.reportSection as ManifestSectionId;
    if (!MANIFEST_REPORT_SECTIONS.includes(sectionId)) continue;

    const gap = gapById.get(sectionId);
    const currentText =
      extractChartTableCell(manifestContent, sectionId) ?? "(not found in manifest.md)";

    const validation = validateSuggestedInstruction(
      raw.suggestedText,
      gap?.gold ?? "",
      gap?.ai ?? "",
    );

    if (!validation.valid) {
      rejected.push({
        reportSection: sectionId,
        suggestedText: raw.suggestedText,
        reason: validation.reason ?? "invalid",
      });
      continue;
    }

    if (raw.suggestedText.trim() === currentText.trim()) {
      rejected.push({
        reportSection: sectionId,
        suggestedText: raw.suggestedText,
        reason: "Identical to current manifest.md rule — no change needed.",
      });
      continue;
    }

    accepted.push({
      reportSection: sectionId,
      reportSectionTitle: MANIFEST_SECTION_TITLES[sectionId],
      promptTarget: raw.promptTarget ?? "chart_table_row",
      currentText,
      suggestedText: raw.suggestedText.trim(),
      rationale: raw.rationale,
      confidence: raw.confidence,
      aiMistake: raw.aiMistake,
      goldIntent: raw.goldIntent,
    });
  }

  return { accepted, rejected };
}

export function formatPromptSuggestionsMarkdown(
  result: SuggestPromptPatchResult,
): string {
  const { accepted, rejected } = result;

  if (!accepted.length && !rejected.length) {
    return "# Prompt suggestions\n\nNo suggestions — gold/AI gaps too small or missing.\n";
  }

  const acceptedBlocks = accepted.map((s, i) => {
    const location =
      s.promptTarget === "chart_table_row"
        ? `\`manifest.md\` → **How to use the chart** → row **${s.reportSectionTitle}**`
        : `\`manifest.md\` → **Voice (Ta bar)**`;

    return [
      `## ${i + 1}. ${s.reportSectionTitle} (\`${s.reportSection}\`)`,
      "",
      `**Edit location:** ${location}`,
      `**Confidence:** ${s.confidence}`,
      "",
      s.aiMistake ? `**AI mistake:** ${s.aiMistake}` : "",
      s.goldIntent ? `**Gold intent:** ${s.goldIntent}` : "",
      "",
      "**Rationale:**",
      s.rationale,
      "",
      "**Current (from manifest.md):**",
      "```",
      s.currentText,
      "```",
      "",
      "**Suggested instruction (paste into chart table cell):**",
      "```",
      s.suggestedText,
      "```",
      "",
      "> Instruction rule only — not report copy. Review, then edit `src/report/prompts/manifest.md`.",
      "",
      "---",
      "",
    ]
      .filter(Boolean)
      .join("\n");
  });

  const rejectedBlocks =
    rejected.length > 0
      ? [
          "## Rejected (do not apply)",
          "",
          "These looked like report prose or copied gold/AI — rewrite manually if needed.",
          "",
          ...rejected.map(
            (r) =>
              `- **${MANIFEST_SECTION_TITLES[r.reportSection]}:** ${r.reason}\n  \`${r.suggestedText.slice(0, 120)}${r.suggestedText.length > 120 ? "…" : ""}\``,
          ),
          "",
          "---",
          "",
        ]
      : [];

  return [
    "# Proposed manifest.md changes",
    "",
    "**Current** = existing rule in `src/report/prompts/manifest.md` (Read from chart table).",
    "**Suggested** = new **instruction** for that table cell — not Ta's report text.",
    "",
    "Apply manually, then re-run:",
    "",
    "```bash",
    "npm run compare -- ref-001",
    "```",
    "",
    "---",
    "",
    ...acceptedBlocks,
    ...rejectedBlocks,
  ].join("\n");
}

/** @deprecated Use SuggestPromptPatchResult.accepted */
export async function suggestManifestPromptPatchesLegacy(
  input: SuggestPromptPatchInput,
): Promise<PromptPatchSuggestion[]> {
  const { accepted } = await suggestManifestPromptPatches(input);
  return accepted;
}
