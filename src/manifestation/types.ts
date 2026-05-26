import type { BirthInput } from "../types/birth-input.js";
import type { SurveyInput } from "../types/survey-input.js";
import type { LLMUsageCost } from "../llm/usage-cost.js";
import type { BaZiChart } from "../types/chart.js";
import type { WesternChartSnapshot } from "../western/chart-builder.js";
import type { VedicChartSnapshot } from "../vedic/chart-builder.js";
import type { BaZiReportSnapshot } from "../bazi/report-extras.js";
import type { ManifestationSectionId } from "./sections.js";

/** Per-system peak window before tri-system merge */
export interface SystemPeakWindow {
  system: "vedic" | "bazi" | "western";
  label: string;
  ageStart: number;
  ageEnd: number;
  yearStart: number;
  yearEnd: number;
  goldenAgeStart?: number;
  goldenAgeEnd?: number;
  goldenYearStart?: number;
  goldenYearEnd?: number;
  peakAge?: number;
  peakYear?: number;
  confidence: "high" | "medium" | "low";
  rationale: string[];
}

export interface PeakEraSynthesis {
  /** Tri-system merged window */
  ageStart: number;
  ageEnd: number;
  yearStart: number;
  yearEnd: number;
  goldenAgeStart: number;
  goldenAgeEnd: number;
  goldenYearStart: number;
  goldenYearEnd: number;
  peakAge: number;
  peakYear: number;
  /** 0–100 approximate progress toward peak window */
  percentComplete: number;
  /** high = all three align; split = material vs spiritual peaks differ */
  alignment: "high" | "partial" | "split";
  /** User's peak window is entirely in the past */
  peakPassed: boolean;
  /** If peak passed, next favorable window */
  nextWindow?: {
    ageStart: number;
    ageEnd: number;
    yearStart: number;
    yearEnd: number;
    label: string;
  };
  foundationPeriod: string;
  gapActions: string[];
  systemWindows: SystemPeakWindow[];
  /** Pre-formatted block for LLM — must be echoed in 序章 */
  narrativeBrief: string;
}

export interface ManifestationCharts {
  bazi: BaZiChart;
  baziSnapshot: BaZiReportSnapshot;
  western: WesternChartSnapshot;
  vedic: VedicChartSnapshot;
}

export interface CategorySignals {
  /** Markdown block per category A–I */
  personality: string;
  temperament: string;
  homeCity: string;
  wealth: string;
  career: string;
  partner: string;
  spirit: string;
  misunderstood: string;
  idealDay: string;
}

export interface ManifestationBundle {
  birthInput: BirthInput;
  survey: SurveyInput;
  charts: ManifestationCharts;
  peak: PeakEraSynthesis;
  signals: CategorySignals;
  /** Full chart appendix for system prompt */
  chartContext: string;
  meta: {
    currentAge: number;
    birthYear: number;
    name?: string;
    generatedAt: string;
  };
}

export interface GenerateManifestationOptions {
  survey?: SurveyInput;
  provider?: "openai" | "anthropic";
  model?: string;
}

export interface GenerateManifestationResult {
  sections: Record<ManifestationSectionId, string>;
  rawMarkdown: string;
  peak: PeakEraSynthesis;
  provider: string;
  model: string;
  meta: ManifestationBundle["meta"];
  usage: LLMUsageCost;
  promptChars: {
    system: number;
    user: number;
  };
}
