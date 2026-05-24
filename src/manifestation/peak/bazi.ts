import type { BaZiChart, LuckPeriodReading } from "../../types/chart.js";
import type { SystemPeakWindow } from "../types.js";
import { periodScore, findPeakYearInPeriod } from "./bazi-scoring.js";

function adjustPeriodScore(
  chart: BaZiChart,
  period: LuckPeriodReading,
  baseScore: number,
): number {
  const age = chart.meta.currentAge;
  let adjusted = baseScore;

  if (age >= period.startAge && age <= period.endAge) adjusted += 3;
  else if (period.startAge > age && period.startAge <= age + 6) adjusted += 2;
  else if (period.endAge < age - 5) adjusted -= 6;

  return adjusted;
}

function pickPeakPeriod(
  chart: BaZiChart,
): { period: LuckPeriodReading; score: number; reasons: string[] } {
  const currentAge = chart.meta.currentAge;
  const scored = chart.luckCycles.periods.map((period) => {
    const { score, reasons } = periodScore(chart, period);
    return {
      period,
      score,
      adjusted: adjustPeriodScore(chart, period, score),
      reasons,
    };
  });

  const horizon = currentAge + 18;
  const pool = scored.filter(
    (s) => s.period.endAge >= currentAge && s.period.startAge <= horizon,
  );
  const candidates = pool.length > 0 ? pool : scored.filter(
    (s) => s.period.endAge >= currentAge,
  );

  candidates.sort(
    (a, b) => b.adjusted - a.adjusted || a.period.startAge - b.period.startAge,
  );

  const best = candidates[0] ?? scored.sort((a, b) => b.adjusted - a.adjusted)[0]!;

  const futureFavorable = candidates.find(
    (s) =>
      s.period.startAge > currentAge && s.period.favorability === "favorable",
  );

  if (
    best.period.endAge < currentAge &&
    futureFavorable &&
    futureFavorable.adjusted >= best.adjusted - 2
  ) {
    return futureFavorable;
  }

  return best;
}

export function analyzeBaZiPeak(chart: BaZiChart): SystemPeakWindow {
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  const best = pickPeakPeriod(chart);
  const peakPeriod = best.period;

  const allScored = chart.luckCycles.periods
    .map((p) => ({ period: p, ...periodScore(chart, p) }))
    .sort((a, b) => b.score - a.score);
  const second = allScored.find(
    (s) => s.period.startAge !== peakPeriod.startAge,
  );

  const span = peakPeriod.endAge - peakPeriod.startAge;
  const goldenStart = peakPeriod.startAge + Math.max(1, Math.round(span * 0.15));
  const goldenEnd = Math.min(
    peakPeriod.endAge,
    goldenStart + Math.min(8, Math.round(span * 0.5)),
  );
  const { peakAge, peakYear } = findPeakYearInPeriod(chart, peakPeriod);

  const confidence: SystemPeakWindow["confidence"] =
    best.score >= 7 ? "high" : best.score >= 4 ? "medium" : "low";

  const rationale = [
    ...best.reasons,
    `${peakPeriod.pillar.stemBranch}大运（${peakPeriod.startAge}–${peakPeriod.endAge}岁）`,
  ];
  if (second && second.score >= best.score - 2) {
    rationale.push(
      `次高峰：${second.period.pillar.stemBranch}（${second.period.startAge}–${second.period.endAge}岁）`,
    );
  }

  const useful = chart.dayMasterAnalysis.usefulGod;
  const usefulLabel = { 木: "木", 火: "火", 土: "土", 金: "金", 水: "水" }[useful];

  return {
    system: "bazi",
    label: `${peakPeriod.pillar.stemBranch}大运 · 用神${usefulLabel}`,
    ageStart: peakPeriod.startAge,
    ageEnd: peakPeriod.endAge,
    yearStart: birthYear + peakPeriod.startAge,
    yearEnd: birthYear + peakPeriod.endAge,
    goldenAgeStart: goldenStart,
    goldenAgeEnd: goldenEnd,
    goldenYearStart: birthYear + goldenStart,
    goldenYearEnd: birthYear + goldenEnd,
    peakAge,
    peakYear,
    confidence,
    rationale,
  };
}

export function formatBaZiPeakForPrompt(window: SystemPeakWindow): string {
  return [
    `- 八字全盛窗口：${window.ageStart}–${window.ageEnd}岁（${window.yearStart}–${window.yearEnd}）`,
    `- 黄金密集期：${window.goldenAgeStart}–${window.goldenAgeEnd}岁`,
    `- 流年锁定高峰：${window.peakYear}年（${window.peakAge}岁）`,
    `- 判定依据：${window.rationale.join("；")}`,
  ].join("\n");
}

export { periodScore, findPeakYearInPeriod } from "./bazi-scoring.js";
