import type { BirthInput } from "../types/birth-input.js";
import type { SurveyInput } from "../types/survey-input.js";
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
  /** Override peak synthesis (e.g. gold fixture calibration) */
  peakOverrides?: Partial<
    Pick<
      PeakEraSynthesis,
      | "ageStart"
      | "ageEnd"
      | "yearStart"
      | "yearEnd"
      | "goldenAgeStart"
      | "goldenAgeEnd"
      | "goldenYearStart"
      | "goldenYearEnd"
      | "peakAge"
      | "peakYear"
      | "percentComplete"
      | "foundationPeriod"
    >
  >;
}

/** Map gold-fixture chartVerified fields to manifestation peak overrides */
export function peakOverridesFromChartVerified(
  chartVerified?: Record<string, string | number>,
): GenerateManifestationOptions["peakOverrides"] | undefined {
  if (!chartVerified) return undefined;

  const parseAgeRange = (note: string): { start?: number; end?: number } => {
    const match = note.match(/(\d{1,2})\s*[–-]\s*(\d{1,2})/);
    if (!match) return {};
    return { start: Number(match[1]), end: Number(match[2]) };
  };

  const overrides: NonNullable<GenerateManifestationOptions["peakOverrides"]> =
    {};

  const window = parseAgeRange(String(chartVerified.peakWindow ?? ""));
  if (window.start !== undefined) overrides.ageStart = window.start;
  if (window.end !== undefined) overrides.ageEnd = window.end;

  const golden = parseAgeRange(String(chartVerified.goldenWindow ?? ""));
  if (golden.start !== undefined) overrides.goldenAgeStart = golden.start;
  if (golden.end !== undefined) overrides.goldenAgeEnd = golden.end;

  const peakNote = String(chartVerified.peakYear ?? "");
  const yearMatch = peakNote.match(/(\d{4})/);
  const ageMatch = peakNote.match(/(\d{1,2})岁/);
  if (yearMatch) overrides.peakYear = Number(yearMatch[1]);
  if (ageMatch) overrides.peakAge = Number(ageMatch[1]);

  const pct = String(chartVerified.percentUnlocked ?? "").match(/(\d{1,2})/);
  if (pct) overrides.percentComplete = Number(pct[1]);

  if (chartVerified.foundationPeriod) {
    overrides.foundationPeriod = String(chartVerified.foundationPeriod);
  }

  return Object.keys(overrides).length ? overrides : undefined;
}

export interface GenerateManifestationResult {
  sections: Record<ManifestationSectionId, string>;
  rawMarkdown: string;
  peak: PeakEraSynthesis;
  provider: string;
  model: string;
  meta: ManifestationBundle["meta"];
}
