import type { BaZiChart } from "./chart.js";

export type PersonaVariantId =
  | "aligned"
  | "misaligned"
  | "career_peak"
  | "career_struggle"
  | "wealth_abundant"
  | "wealth_scarce"
  | "relationship_harmony"
  | "relationship_isolation"
  | "inner_wisdom"
  | "inner_restlessness"
  | "health_vital"
  | "health_depleted";

export type PersonaPath = "best" | "worst" | "aspect";

export interface PersonaVariant {
  id: PersonaVariantId;
  path: PersonaPath;
  label: string;
  labelChinese: string;
  description: string;
  baziBasis: string[];
  lifeThemes: string[];
  emotionalTone: string;
  speakingStyle: string;
  likelyOutcomes: string[];
  warnings: string[];
  cultivationAdvice: string[];
}

export interface FutureSelfBundle {
  chart: BaZiChart;
  targetAge: number;
  variants: PersonaVariant[];
  primaryVariants: {
    best: PersonaVariant;
    worst: PersonaVariant;
  };
}

export interface ChatSystemPrompt {
  variantId: PersonaVariantId;
  /** Persona + instructions (without chart appendix). */
  systemPrompt: string;
  /** Structured BaZi chart summary appendix. */
  chartContext: string;
  /** Persona + chart — the complete system string for the LLM. Never truncated. */
  fullSystemContent: string;
  guardrails: string[];
  meta: {
    currentAge: number;
    targetAge: number;
    targetYear: number;
  };
}
