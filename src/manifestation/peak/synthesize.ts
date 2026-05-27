import type { BaZiChart } from "../../types/chart.js";
import type { BirthInput } from "../../types/birth-input.js";
import type { SurveyInput } from "../../types/survey-input.js";
import type { BaZiReportSnapshot } from "../../bazi/report-extras.js";
import type { WesternChartSnapshot } from "../../western/chart-builder.js";
import type { VedicChartSnapshot } from "../../vedic/chart-builder.js";
import type {
  PeakEraSynthesis,
  SystemPeakWindow,
} from "../types.js";
import { analyzeBaZiPeak } from "./bazi.js";
import { analyzeWesternPeak } from "./western.js";
import { analyzeVedicPeak } from "./vedic.js";
import {
  buildGapActions,
  buildGapActionClosingGuide,
  buildGapActionWritingRules,
} from "./gap-actions.js";

function overlapYears(
  a: { start: number; end: number },
  b: { start: number; end: number },
): number {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return Math.max(0, end - start);
}

/** STEP 4: Vedic primary, BaZi validates, Western enriches — not a naive average */
function mergeWindows(
  vedic: SystemPeakWindow,
  bazi: SystemPeakWindow,
  western: SystemPeakWindow,
  birthYear: number,
): Pick<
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
> {
  let ageStart = vedic.ageStart;
  let ageEnd = vedic.ageEnd;

  const vedicBaziOverlap = overlapYears(
    { start: vedic.ageStart, end: vedic.ageEnd },
    { start: bazi.ageStart, end: bazi.ageEnd },
  );

  if (vedicBaziOverlap >= 4) {
    ageStart = Math.max(vedic.ageStart, bazi.ageStart);
    ageEnd = Math.min(vedic.ageEnd, bazi.ageEnd);
  } else if (vedicBaziOverlap > 0) {
    ageStart = Math.round((vedic.ageStart + bazi.ageStart) / 2);
    ageEnd = Math.round((vedic.ageEnd + bazi.ageEnd) / 2);
  } else if (vedic.ageStart > bazi.ageEnd + 5 || bazi.ageStart > vedic.ageEnd + 5) {
    // Systems diverge — anchor on Vedic (STEP 1) but clip to plausible adult window
    ageStart = vedic.ageStart;
    ageEnd = vedic.ageEnd;
  }

  const goldenAgeStart = Math.max(
    ageStart + 1,
    vedic.goldenAgeStart ?? ageStart,
    bazi.goldenAgeStart ?? ageStart,
    western.goldenAgeStart ?? ageStart,
  );
  const goldenAgeEnd = Math.min(
    ageEnd,
    vedic.goldenAgeEnd ?? ageEnd,
    bazi.goldenAgeEnd ?? ageEnd,
    western.goldenAgeEnd ?? ageEnd,
  );

  const safeGoldenEnd = Math.max(goldenAgeStart + 2, goldenAgeEnd);

  const peakCandidates = [
    { age: vedic.peakAge, year: vedic.peakYear, weight: 3 },
    { age: bazi.peakAge, year: bazi.peakYear, weight: 2 },
    { age: western.peakAge, year: western.peakYear, weight: 1 },
  ].filter(
    (c): c is { age: number; year: number; weight: number } =>
      c.age !== undefined &&
      c.year !== undefined &&
      c.age >= goldenAgeStart &&
      c.age <= safeGoldenEnd,
  );

  let peakAge: number;
  let peakYear: number;

  if (peakCandidates.length > 0) {
    peakCandidates.sort((a, b) => b.weight - a.weight);
    peakAge = peakCandidates[0]!.age;
    peakYear = peakCandidates[0]!.year;
  } else {
    peakAge = Math.round((goldenAgeStart + safeGoldenEnd) / 2);
    peakYear = birthYear + peakAge;
  }

  return {
    ageStart,
    ageEnd,
    yearStart: birthYear + ageStart,
    yearEnd: birthYear + ageEnd,
    goldenAgeStart,
    goldenAgeEnd: safeGoldenEnd,
    goldenYearStart: birthYear + goldenAgeStart,
    goldenYearEnd: birthYear + safeGoldenEnd,
    peakAge,
    peakYear,
  };
}

function computeAlignment(
  vedic: SystemPeakWindow,
  bazi: SystemPeakWindow,
  western: SystemPeakWindow,
): PeakEraSynthesis["alignment"] {
  const vb = overlapYears(
    { start: vedic.ageStart, end: vedic.ageEnd },
    { start: bazi.ageStart, end: bazi.ageEnd },
  );
  const vw = overlapYears(
    { start: vedic.ageStart, end: vedic.ageEnd },
    { start: western.ageStart, end: western.ageEnd },
  );
  const bw = overlapYears(
    { start: bazi.ageStart, end: bazi.ageEnd },
    { start: western.ageStart, end: western.ageEnd },
  );

  if (vb >= 5 && (vw >= 3 || bw >= 3)) return "high";
  if (vb >= 2 || vw >= 4 || bw >= 4) return "partial";
  return "split";
}

function computePercentComplete(
  currentAge: number,
  ageStart: number,
  ageEnd: number,
  foundationStartAge: number,
): number {
  if (currentAge >= ageEnd) return 100;
  if (currentAge >= ageStart) {
    const inWindow =
      ((currentAge - ageStart) / Math.max(1, ageEnd - ageStart)) * 45;
    return Math.min(95, Math.round(50 + inWindow));
  }

  const prepSpan = ageStart - foundationStartAge;
  if (prepSpan <= 0) {
    return Math.min(40, Math.max(5, Math.round((currentAge / ageStart) * 30)));
  }

  const progress = (currentAge - foundationStartAge) / prepSpan;
  return Math.min(48, Math.max(5, Math.round(progress * 45 + 5)));
}

function describeFoundation(
  chart: BaZiChart,
  vedic: VedicChartSnapshot,
): string {
  const current = chart.luckCycles.periods.find(
    (p) =>
      chart.meta.currentAge >= p.startAge &&
      chart.meta.currentAge <= p.endAge,
  );
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  const parts: string[] = [];

  if (current) {
    parts.push(
      `${birthYear + current.startAge}–${birthYear + current.endAge} ${current.pillar.stemBranch}大运`,
    );
  }
  parts.push(
    `${vedic.currentMahadasha.startYear}–${vedic.currentMahadasha.endYear} ${vedic.currentMahadasha.lord} Mahadasha`,
  );
  return parts.join(" + ");
}

function foundationStartAge(
  chart: BaZiChart,
  vedic: VedicChartSnapshot,
): number {
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  return Math.max(0, vedic.currentMahadasha.startYear - birthYear);
}

function buildNarrativeBrief(
  merged: PeakEraSynthesis,
  vedic: SystemPeakWindow,
  bazi: SystemPeakWindow,
  western: SystemPeakWindow,
  survey: SurveyInput,
): string {
  const lines = [
    `三系统综合判定（alignment=${merged.alignment}）：`,
    `Vedic STEP1：${vedic.yearStart}–${vedic.yearEnd}，高峰 ${vedic.peakYear}年`,
    `八字 STEP2：${bazi.label}，${bazi.yearStart}–${bazi.yearEnd}`,
    `西方 STEP3：${western.label}（${western.yearStart}–${western.yearEnd}）`,
    `合并窗口：${merged.ageStart}–${merged.ageEnd}岁（${merged.yearStart}–${merged.yearEnd}）`,
    `黄金密集期：${merged.goldenAgeStart}–${merged.goldenAgeEnd}岁（${merged.goldenYearStart}–${merged.goldenYearEnd}）`,
    `最强单年：${merged.peakYear}年（${merged.peakAge}岁）`,
    `进度约 ${merged.percentComplete}%（基于当前 Mahadasha/大运 → 全盛窗口）`,
    `地基期：${merged.foundationPeriod}`,
    buildGapActionWritingRules(),
    "",
    "三件事（预计算素材 · 须译成白话行动，不可照抄）：",
    ...merged.gapActions,
    "",
    buildGapActionClosingGuide(survey, merged),
  ];
  if (merged.peakPassed && merged.nextWindow) {
    lines.push(
      `已过首峰 — 下一窗口 ${merged.nextWindow.yearStart}–${merged.nextWindow.yearEnd}（${merged.nextWindow.label}）`,
    );
  }
  if (merged.alignment === "split") {
    lines.push(
      "系统分歧：序章可分开描述「物质/事业全盛」与「心理/灵性全盛」，勿强行合并为同一年",
    );
  }
  return lines.join("\n");
}

export function synthesizePeakEra(
  input: BirthInput,
  chart: BaZiChart,
  vedic: VedicChartSnapshot,
  options: {
    snapshot: BaZiReportSnapshot;
    western: WesternChartSnapshot;
    survey: SurveyInput;
  },
  now: Date = new Date(),
): PeakEraSynthesis {
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  const vedicWindow = analyzeVedicPeak(input, vedic, now);
  const baziWindow = analyzeBaZiPeak(chart);
  const westernWindow = analyzeWesternPeak(input, now);

  const currentAge = chart.meta.currentAge;
  const merged = mergeWindows(
    vedicWindow,
    baziWindow,
    westernWindow,
    birthYear,
  );
  const alignment = computeAlignment(vedicWindow, baziWindow, westernWindow);

  const peakPassed = currentAge > merged.ageEnd;
  let nextWindow: PeakEraSynthesis["nextWindow"];

  if (peakPassed) {
    const futureBazi = chart.luckCycles.periods.find(
      (p) => p.startAge > currentAge && p.favorability === "favorable",
    );
    if (futureBazi) {
      nextWindow = {
        ageStart: futureBazi.startAge,
        ageEnd: futureBazi.endAge,
        yearStart: birthYear + futureBazi.startAge,
        yearEnd: birthYear + futureBazi.endAge,
        label: `${futureBazi.pillar.stemBranch}用神大运`,
      };
    }
  }

  const percentComplete = computePercentComplete(
    currentAge,
    merged.ageStart,
    merged.ageEnd,
    foundationStartAge(chart, vedic),
  );

  const gapActions = buildGapActions({
    input,
    chart,
    snapshot: options.snapshot,
    western: options.western,
    vedic,
    survey: options.survey,
    peak: {
      goldenYearStart: merged.goldenYearStart,
      goldenYearEnd: merged.goldenYearEnd,
      peakYear: merged.peakYear,
      percentComplete,
      alignment,
    },
  });

  const base: PeakEraSynthesis = {
    ...merged,
    percentComplete,
    alignment,
    peakPassed,
    nextWindow,
    foundationPeriod: describeFoundation(chart, vedic),
    gapActions,
    systemWindows: [vedicWindow, baziWindow, westernWindow],
    narrativeBrief: "",
  };

  base.narrativeBrief = buildNarrativeBrief(
    base,
    vedicWindow,
    baziWindow,
    westernWindow,
    options.survey,
  );

  return base;
}
