import type { ChatSystemPrompt } from "../types/persona.js";

const CHART_SECTION_HEADER = "# Tri-System Chart Reference (八字 · 西方 · 吠陀 · 问卷)";

type SystemPromptParts = Pick<
  ChatSystemPrompt,
  "systemPrompt" | "chartContext"
>;

/**
 * Assembles the complete system string sent to the LLM.
 * This is the single source of truth — no truncation, no splitting across calls.
 */
export function buildFullSystemContent(parts: SystemPromptParts): string {
  return [
    parts.systemPrompt,
    "",
    "---",
    "",
    CHART_SECTION_HEADER,
    "",
    parts.chartContext,
  ].join("\n");
}

export function estimateTokensFromChars(charCount: number): number {
  // Rough heuristic for English + some Chinese: ~4 chars per token
  return Math.ceil(charCount / 4);
}

export function getPromptStats(prompt: ChatSystemPrompt): {
  personaCharCount: number;
  chartCharCount: number;
  fullSystemCharCount: number;
  estimatedTokens: number;
} {
  const fullSystem = buildFullSystemContent(prompt);
  return {
    personaCharCount: prompt.systemPrompt.length,
    chartCharCount: prompt.chartContext.length,
    fullSystemCharCount: fullSystem.length,
    estimatedTokens: estimateTokensFromChars(fullSystem.length),
  };
}
