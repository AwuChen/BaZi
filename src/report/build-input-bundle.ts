import { generateBaZiChart } from "../bazi/chart-builder.js";
import { buildBaZiReportSnapshot } from "../bazi/report-extras.js";
import type { BirthInput } from "../types/birth-input.js";
import type { SurveyInput } from "../types/survey-input.js";
import { generateWesternChart } from "../western/chart-builder.js";
import { generateVedicChart } from "../vedic/chart-builder.js";
import { formatWesternForPrompt } from "../western/chart-builder.js";
import { formatVedicForPrompt } from "../vedic/chart-builder.js";
import {
  buildCombinedChartSummary,
  formatBaZiForPrompt,
  formatSurveyForPrompt,
  type ReportInputBundle,
} from "./format-input.js";
import { buildBaZiPeakSignals, formatBaZiPeakSignals } from "../bazi/peak-signals.js";
import {
  buildBaZiPersonalitySignals,
} from "../bazi/personality-signals.js";
import {
  buildWesternPersonalitySignals,
} from "../western/personality-signals.js";
import {
  buildVedicPersonalitySignals,
} from "../vedic/personality-signals.js";
import { computePeakEraSynthesis } from "./peak-synthesis.js";
import type { PeakEraSynthesis, PeakEraOverrides } from "./peak-synthesis.js";

export function buildReportInputBundle(
  birthInput: BirthInput,
  survey: SurveyInput,
  options: { peakOverrides?: PeakEraOverrides } = {},
): ReportInputBundle {
  const chart = generateBaZiChart(birthInput, { mode: "years_ahead", years: 0 });
  const bazi = buildBaZiReportSnapshot(chart);
  const baziPeakSignals = buildBaZiPeakSignals(chart);
  const baziPersonalitySignals = buildBaZiPersonalitySignals(chart);
  const western = generateWesternChart(birthInput);
  const westernPersonalitySignals = buildWesternPersonalitySignals(birthInput);
  const vedic = generateVedicChart(birthInput);
  const vedicPersonalitySignals = buildVedicPersonalitySignals(birthInput);

  const partial: Omit<ReportInputBundle, "peakEra" | "combinedSummary"> = {
    name: birthInput.name ?? "你",
    currentAge: chart.meta.currentAge,
    bazi,
    baziPeakSignals,
    baziPersonalitySignals,
    western,
    westernPersonalitySignals,
    vedic,
    vedicPersonalitySignals,
    survey,
  };

  const peakEra = computePeakEraSynthesis(
    { ...partial, peakEra: {} as PeakEraSynthesis, combinedSummary: "" },
    { overrides: options.peakOverrides },
  );
  const bundle: ReportInputBundle = { ...partial, peakEra, combinedSummary: "" };
  bundle.combinedSummary = buildCombinedChartSummary(bundle);
  return bundle;
}

export function formatStructuredInput(bundle: ReportInputBundle): string {
  return [
    `用户姓名/昵称：${bundle.name}`,
    `用户当前年龄：${bundle.currentAge}`,
    "",
    "[八字]",
    formatBaZiForPrompt(bundle.bazi),
    "",
    "[西方占星]",
    formatWesternForPrompt(bundle.western),
    "",
    "[吠陀占星]",
    formatVedicForPrompt(bundle.vedic),
    "",
    "[问卷回答]",
    formatSurveyForPrompt(bundle.survey),
  ].join("\n");
}

export type { ReportInputBundle };
