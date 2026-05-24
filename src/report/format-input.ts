import type { BaZiReportSnapshot } from "../bazi/report-extras.js";
import type { BaZiPeakSignals } from "../bazi/peak-signals.js";
import type { BaZiPersonalitySignals } from "../bazi/personality-signals.js";
import type { WesternPersonalitySignals } from "../western/personality-signals.js";
import type { VedicPersonalitySignals } from "../vedic/personality-signals.js";
import type { SurveyInput } from "../types/survey-input.js";
import {
  CONFUSION_LABELS,
  DREAM_LOCATION_LABELS,
  PEAK_ARRIVAL_LABELS,
} from "../types/survey-input.js";
import type { WesternChartSnapshot } from "../western/chart-builder.js";
import type { VedicChartSnapshot } from "../vedic/chart-builder.js";
import type { PeakEraSynthesis } from "./peak-synthesis.js";
import { formatPeakEraSynthesis } from "./peak-synthesis.js";
import { formatBaZiPeakSignals } from "../bazi/peak-signals.js";
import { formatBaZiPersonalitySignals } from "../bazi/personality-signals.js";
import { formatWesternPersonalitySignals } from "../western/personality-signals.js";
import { formatVedicPersonalitySignals } from "../vedic/personality-signals.js";

const ELEMENT_ZH: Record<string, string> = {
  木: "木",
  火: "火",
  土: "土",
  金: "金",
  水: "水",
};

export interface ReportInputBundle {
  name: string;
  currentAge: number;
  bazi: BaZiReportSnapshot;
  baziPeakSignals: BaZiPeakSignals;
  baziPersonalitySignals: BaZiPersonalitySignals;
  western: WesternChartSnapshot;
  westernPersonalitySignals: WesternPersonalitySignals;
  vedic: VedicChartSnapshot;
  vedicPersonalitySignals: VedicPersonalitySignals;
  survey: SurveyInput;
  peakEra: PeakEraSynthesis;
  combinedSummary: string;
}

export function formatPersonalityPrecomputed(bundle: ReportInputBundle): string {
  return [
    "## PRECOMPUTED · 性格与心态 signals",
    "",
    "**Use these facts in 性格与心态 — translate into scenes, do not dump as jargon list.**",
    "",
    "### 八字",
    formatBaZiPersonalitySignals(bundle.baziPersonalitySignals),
    "",
    "### 西方",
    formatWesternPersonalitySignals(bundle.westernPersonalitySignals),
    "",
    "### 吠陀",
    formatVedicPersonalitySignals(bundle.vedicPersonalitySignals),
  ].join("\n");
}

export function formatSurveyForPrompt(survey: SurveyInput): string {
  return [
    `- 目前最大的困惑：${CONFUSION_LABELS[survey.biggestConfusion]}`,
    `- 梦想中的生活发生在哪里：${DREAM_LOCATION_LABELS[survey.dreamLocation]}`,
    `- 觉得自己一直被误解的地方：${survey.misunderstoodAbout}`,
    `- 最害怕的事：${survey.biggestFear}`,
    `- 你认为自己的巅峰还没到来吗：${PEAK_ARRIVAL_LABELS[survey.peakStillAhead]}`,
  ].join("\n");
}

export function formatBaZiForPrompt(bazi: BaZiReportSnapshot): string {
  return [
    `- 日主：${bazi.dayMaster}`,
    `- 喜用神：${ELEMENT_ZH[bazi.usefulGod] ?? bazi.usefulGod}`,
    `- 忌神：${ELEMENT_ZH[bazi.tabooGod] ?? bazi.tabooGod}`,
    `- 当前大运：${bazi.currentLuck.label}`,
    `- 下一大运：${bazi.nextLuck?.label ?? "—"}`,
    `- 巅峰大运年龄区间：${bazi.peakAgeRange.start}—${bazi.peakAgeRange.end}岁`,
    `- 子女宫主星：${bazi.childrenPalace}`,
    `- 特殊神煞：${bazi.specialStars}`,
    `- 配偶宫（日支）：${bazi.spousePalace}`,
    `- 财星格局：${bazi.wealthPattern}`,
    `- 输出类型：${bazi.outputType}`,
  ].join("\n");
}

export function buildCombinedChartSummary(bundle: ReportInputBundle): string {
  return [
    `# Report Input Bundle — ${bundle.name || "User"}`,
    `Current age: ${bundle.currentAge}`,
    "",
    formatPeakEraSynthesis(bundle.peakEra),
    "",
    formatPersonalityPrecomputed(bundle),
    "",
    "## 八字（含大运全表）",
    formatBaZiForPrompt(bundle.bazi),
    "",
    formatBaZiPeakSignals(bundle.baziPeakSignals),
    "",
    "## 西方占星",
    bundle.western.chartSummary
      .replace("=== Western Natal Chart (西方占星) ===", "")
      .trim(),
    "",
    "## 吠陀占星",
    bundle.vedic.chartSummary
      .replace("=== Vedic Chart (吠陀占星 · Lahiri) ===", "")
      .trim(),
    "",
    "## 问卷回答",
    formatSurveyForPrompt(bundle.survey),
  ].join("\n");
}
