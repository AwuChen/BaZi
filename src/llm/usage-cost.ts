import type { LLMProviderId } from "./providers/types.js";
import { estimateTokensFromChars } from "./assemble.js";

export interface LLMTokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  /** True when input/output counts were estimated (API omitted usage). */
  estimated: boolean;
}

export interface LLMUsageCost extends LLMTokenUsage {
  provider: LLMProviderId;
  model: string;
  /** USD; null if model pricing unknown */
  costUsd: number | null;
  inputCostUsd: number | null;
  outputCostUsd: number | null;
  /** $ per 1M tokens used for this estimate */
  pricing?: {
    inputPer1M: number;
    outputPer1M: number;
  };
}

interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
}

/** Published list prices (USD per 1M tokens). Update when vendors change rates. */
const MODEL_PRICING: Record<string, ModelPricing> = {
  "gpt-4o": { inputPer1M: 2.5, outputPer1M: 10 },
  "gpt-4o-mini": { inputPer1M: 0.15, outputPer1M: 0.6 },
  "gpt-4.1": { inputPer1M: 2.0, outputPer1M: 8.0 },
  "gpt-4.1-mini": { inputPer1M: 0.4, outputPer1M: 1.6 },
  "claude-sonnet-4-20250514": { inputPer1M: 3.0, outputPer1M: 15.0 },
  "claude-3-5-sonnet-20241022": { inputPer1M: 3.0, outputPer1M: 15.0 },
  "claude-3-5-haiku-20241022": { inputPer1M: 0.8, outputPer1M: 4.0 },
};

const PRICING_PREFIX: Array<{ prefix: string; pricing: ModelPricing }> = [
  { prefix: "gpt-4o-mini", pricing: MODEL_PRICING["gpt-4o-mini"]! },
  { prefix: "gpt-4o", pricing: MODEL_PRICING["gpt-4o"]! },
  { prefix: "gpt-4.1-mini", pricing: MODEL_PRICING["gpt-4.1-mini"]! },
  { prefix: "gpt-4.1", pricing: MODEL_PRICING["gpt-4.1"]! },
  { prefix: "claude-sonnet-4", pricing: MODEL_PRICING["claude-sonnet-4-20250514"]! },
  { prefix: "claude-3-5-haiku", pricing: MODEL_PRICING["claude-3-5-haiku-20241022"]! },
  { prefix: "claude-3-5-sonnet", pricing: MODEL_PRICING["claude-3-5-sonnet-20241022"]! },
];

export function resolveModelPricing(model: string): ModelPricing | undefined {
  if (MODEL_PRICING[model]) return MODEL_PRICING[model];
  return PRICING_PREFIX.find((entry) => model.startsWith(entry.prefix))?.pricing;
}

export function estimateChatInputTokens(system: string, userMessage: string): number {
  return estimateTokensFromChars(system.length + userMessage.length);
}

export function buildUsageCost(
  provider: LLMProviderId,
  model: string,
  usage: { inputTokens?: number; outputTokens?: number } | undefined,
  fallback?: { system: string; userMessage: string; outputText: string },
): LLMUsageCost {
  let inputTokens = usage?.inputTokens;
  let outputTokens = usage?.outputTokens;
  let estimated = false;

  if (inputTokens === undefined && fallback) {
    inputTokens = estimateChatInputTokens(fallback.system, fallback.userMessage);
    estimated = true;
  }
  if (outputTokens === undefined && fallback) {
    outputTokens = estimateTokensFromChars(fallback.outputText.length);
    estimated = true;
  }

  inputTokens ??= 0;
  outputTokens ??= 0;

  const pricing = resolveModelPricing(model);
  let inputCostUsd: number | null = null;
  let outputCostUsd: number | null = null;
  let costUsd: number | null = null;

  if (pricing) {
    inputCostUsd = (inputTokens / 1_000_000) * pricing.inputPer1M;
    outputCostUsd = (outputTokens / 1_000_000) * pricing.outputPer1M;
    costUsd = inputCostUsd + outputCostUsd;
  }

  return {
    provider,
    model,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    estimated,
    costUsd,
    inputCostUsd,
    outputCostUsd,
    pricing,
  };
}

export function formatUsageCostLine(usage: LLMUsageCost): string {
  const cost =
    usage.costUsd === null
      ? "cost n/a (unknown model pricing)"
      : `$${usage.costUsd.toFixed(4)} USD`;
  const est = usage.estimated ? " (estimated tokens)" : "";
  return (
    `Tokens: ${usage.inputTokens.toLocaleString()} in + ${usage.outputTokens.toLocaleString()} out = ${usage.totalTokens.toLocaleString()} total · ${cost}${est}`
  );
}

export function formatUsageCostDetail(usage: LLMUsageCost): string[] {
  const lines = [
    formatUsageCostLine(usage),
    `Provider: ${usage.provider}/${usage.model}`,
  ];
  if (usage.pricing) {
    lines.push(
      `Rates: $${usage.pricing.inputPer1M}/1M in · $${usage.pricing.outputPer1M}/1M out`,
    );
  }
  if (usage.estimated) {
    lines.push("Note: API did not return token counts — figures are char-based estimates.");
  }
  return lines;
}
