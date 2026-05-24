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
  promptTarget: "chart_table_row" | "section_spec" | "voice_do" | "voice_dont";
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
  /** Present when --suggest ran but nothing to apply */
  diagnostics?: {
    gapsAnalyzed: Array<{ id: ManifestSectionId; title: string; overlap: number }>;
    rawSuggestionCount: number;
    unknownSectionIds: string[];
  };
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
  peak_era: "**全盛时期**",
  personality: "**性格与心态**",
  temperament: "**气质与样貌**",
  home_city: "**房屋与城市**",
  wealth: "**钱途与丰盛**",
  career: "**天命事业**",
  partner: "**伴侣与家庭**",
  spirit: "**精神与享受**",
  misunderstood: "**被误读的地方**",
  ideal_day: "**日常一天**",
};

const INSTRUCTION_VERBS =
  /\b(list|pick|name|scan|read|use|state|compare|frame|add|never|do not|don't|must|should|require|avoid|if|when|open with|translate|derive|pick peak|identify|cross-reference|synthesize)\b|必须|禁止|不要|需要|列出|使用|命名|要求|不得|务必|交叉验证|综合/i;

const SECTION_ID_ALIASES: Record<string, ManifestSectionId> = {
  peak_era: "peak_era",
  peak_hook: "peak_era",
  "全盛时期": "peak_era",
  personality: "personality",
  "性格与心态": "personality",
  temperament: "temperament",
  "气质与样貌": "temperament",
  home_city: "home_city",
  "房屋与城市": "home_city",
  future_home: "home_city",
  wealth: "wealth",
  "钱途与丰盛": "wealth",
  career: "career",
  "天命事业": "career",
  partner: "partner",
  "伴侣与家庭": "partner",
  spirit: "spirit",
  "精神与享受": "spirit",
  misunderstood: "misunderstood",
  "被误读的地方": "misunderstood",
  ideal_day: "ideal_day",
  "日常一天": "ideal_day",
};

const SECTIONS_WITH_SPEC_BLOCK = new Set<ManifestSectionId>(["personality"]);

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

/** Extract § section spec block (e.g. §性格与心态) when present */
export function extractSectionSpecBlock(
  manifestContent: string,
  sectionId: ManifestSectionId,
): string | undefined {
  const title = MANIFEST_SECTION_TITLES[sectionId];
  const header = new RegExp(
    `## §${title}\\s*—\\s*section spec\\s*([\\s\\S]*?)(?=\\n## |\\n---\\n\\n## How to use|$)`,
  );
  const match = manifestContent.match(header);
  return match?.[1]?.trim();
}

export function extractPromptRule(
  manifestContent: string,
  sectionId: ManifestSectionId,
): { text: string; target: PromptPatchSuggestion["promptTarget"] } {
  if (SECTIONS_WITH_SPEC_BLOCK.has(sectionId)) {
    const spec = extractSectionSpecBlock(manifestContent, sectionId);
    if (spec) {
      return { text: spec, target: "section_spec" };
    }
  }
  const table = extractChartTableCell(manifestContent, sectionId);
  return {
    text: table ?? "(row not found in manifest.md)",
    target: "chart_table_row",
  };
}

function normalizeReportSectionId(raw: string): ManifestSectionId | undefined {
  const key = raw.trim();
  if (SECTION_ID_ALIASES[key]) return SECTION_ID_ALIASES[key];
  const lower = key.toLowerCase();
  if (SECTION_ID_ALIASES[lower]) return SECTION_ID_ALIASES[lower];
  if (MANIFEST_REPORT_SECTIONS.includes(key as ManifestSectionId)) {
    return key as ManifestSectionId;
  }
  return undefined;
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
  if (text.length > 2500) {
    return { valid: false, reason: "Too long — keep instruction rules concise." };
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
    return {
      accepted: [],
      rejected: [],
      diagnostics: { gapsAnalyzed: [], rawSuggestionCount: 0, unknownSectionIds: [] },
    };
  }

  const gapBrief = topGaps.map((row) => {
    const rule = extractPromptRule(manifestContent, row.id);
    return {
      id: row.id,
      title: MANIFEST_SECTION_TITLES[row.id],
      currentRule: rule.text,
      promptTarget: rule.target,
      gold: row.gold,
      ai: row.ai,
      overlap: Math.round(overlapRatio(row.gold, row.ai) * 100),
    };
  });

  const system = [
    "You write INSTRUCTION RULES for manifest.md — not manifestation report prose.",
    "",
    "The chart table cell tells the AI HOW to use tri-system data (八字 + 西方 + 吠陀). It must:",
    "- Use imperatives (List, Pick, Name, Never, Do not, Must, State, Cross-reference, Synthesize)",
    "- Reference chart fields from BaZi, Western, and Vedic appendices",
    "- NEVER be copy-paste from Ta gold or AI report output",
    "- NEVER start with user-facing scene prose — that is report text, not instructions",
    "",
    "Return ONLY valid JSON:",
    JSON.stringify(
      {
        suggestions: [
          {
            reportSection: "peak_era",
            promptTarget: "chart_table_row",
            suggestedText:
              "Run STEP 1–5 synthesis. State age range + peak year from Vedic Dasha verified by BaZi 用神大运. Include % unlocked and gap-closers. Never say 'you will peak at X'.",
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
    "- reportSection MUST be one of: peak_era, personality, temperament, home_city, wealth, career, partner, spirit, misunderstood, ideal_day",
    "- One suggestion per reportSection listed in the user message",
    "- suggestedText replaces the chart table cell OR § section spec instructions — write imperative rules, not report prose",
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
          `CURRENT manifest.md (${g.promptTarget}):`,
          g.currentRule.length > 1400
            ? g.currentRule.slice(0, 1400) + "\n…(truncated for suggester context)"
            : g.currentRule,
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
    "Write improved INSTRUCTION rules for each section listed.",
    "",
    "For personality (性格与心态): suggest edits to § section spec **Output structure** — must enforce labeled blocks (八字的角度 / 西方星盘的角度 / 印度星盘的角度 + 4 labeled subsections). Never suggest collapsing to 2–3 paragraphs.",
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
  const unknownSectionIds: string[] = [];
  const gapById = new Map(topGaps.map((g) => [g.id, g]));

  for (const raw of parsed.suggestions ?? []) {
    const suggestedText = (raw.suggestedText ?? "").trim();
    if (!suggestedText) {
      rejected.push({
        reportSection: "peak_era",
        suggestedText: "(empty)",
        reason: "Missing suggestedText.",
      });
      continue;
    }

    const sectionId = normalizeReportSectionId(raw.reportSection ?? "");
    if (!sectionId) {
      unknownSectionIds.push(String(raw.reportSection ?? "(missing)"));
      continue;
    }

    const gap = gapById.get(sectionId);
    if (!gap) {
      rejected.push({
        reportSection: sectionId,
        suggestedText: raw.suggestedText,
        reason: "Section not in current gap list — skipped.",
      });
      continue;
    }

    const rule = extractPromptRule(manifestContent, sectionId);
    const currentText = rule.text;

    const validation = validateSuggestedInstruction(
      suggestedText,
      gap?.gold ?? "",
      gap?.ai ?? "",
    );

    if (!validation.valid) {
      rejected.push({
        reportSection: sectionId,
        suggestedText,
        reason: validation.reason ?? "invalid",
      });
      continue;
    }

    if (suggestedText === currentText.trim()) {
      rejected.push({
        reportSection: sectionId,
        suggestedText,
        reason: "Identical to current manifest.md rule — no change needed.",
      });
      continue;
    }

    accepted.push({
      reportSection: sectionId,
      reportSectionTitle: MANIFEST_SECTION_TITLES[sectionId],
      promptTarget: rule.target,
      currentText,
      suggestedText,
      rationale: raw.rationale,
      confidence: raw.confidence,
      aiMistake: raw.aiMistake,
      goldIntent: raw.goldIntent,
    });
  }

  for (const unknown of unknownSectionIds) {
    rejected.push({
      reportSection: "peak_era",
      suggestedText: `(unknown id: ${unknown})`,
      reason: `Invalid reportSection "${unknown}" — use peak_era, personality, etc.`,
    });
  }

  return {
    accepted,
    rejected,
    diagnostics: {
      gapsAnalyzed: gapBrief.map((g) => ({
        id: g.id,
        title: g.title,
        overlap: g.overlap,
      })),
      rawSuggestionCount: parsed.suggestions?.length ?? 0,
      unknownSectionIds,
    },
  };
}

export function formatPromptSuggestionsMarkdown(
  result: SuggestPromptPatchResult,
): string {
  const { accepted, rejected, diagnostics } = result;

  if (!accepted.length && !rejected.length) {
    const gapLines =
      diagnostics?.gapsAnalyzed.length
        ? diagnostics.gapsAnalyzed.map(
            (g) =>
              `- **${g.title}** (\`${g.id}\`) — gold/AI overlap **${g.overlap}%**`,
          )
        : ["- _(no sections with both gold and AI filled)_"];

    return [
      "# Prompt suggestions",
      "",
      "No accepted or rejected patches this run.",
      "",
      "## Likely cause",
      diagnostics?.rawSuggestionCount === 0
        ? "The suggester LLM returned **zero** suggestions. Re-run, or edit `manifest.md` manually from `compare.md`."
        : "Suggestions were returned but **none matched** valid section IDs or failed before validation.",
      "",
      "## Gaps analyzed",
      ...gapLines,
      "",
      diagnostics?.unknownSectionIds.length
        ? `Unknown reportSection ids from LLM: ${diagnostics.unknownSectionIds.join(", ")}`
        : "",
      "",
      "Manual next step: read `compare.md` for peak_era / personality → edit `manifest.md` § blocks or chart table.",
      "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  const acceptedBlocks = accepted.map((s, i) => {
    const location =
      s.promptTarget === "section_spec"
        ? `\`manifest.md\` → **§${s.reportSectionTitle} — section spec**`
        : s.promptTarget === "chart_table_row"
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
