import type { BaZiChart, LuckPeriodReading } from "../types/chart.js";
import { BRANCH_ELEMENT } from "@4n6h4x0r/stem-branch";

export interface LuckPeriodSummary {
  pillar: string;
  ages: string;
  years: string;
  favorability: string;
  stemTenGod: string;
  branchTenGod: string;
}

export interface BaZiPeakSignals {
  luckPeriods: LuckPeriodSummary[];
  officerNote: string;
  creativeOutputNote: string;
  currentPeriodAnalysis: string;
  nextPeriodAnalysis: string;
}

function summarizeLuckPeriod(
  chart: BaZiChart,
  period: LuckPeriodReading,
): LuckPeriodSummary {
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  return {
    pillar: period.pillar.stemBranch,
    ages: `${period.startAge}–${period.endAge}岁`,
    years: `${birthYear + period.startAge}–${birthYear + period.endAge}`,
    favorability: period.favorability,
    stemTenGod: period.stemTenGod,
    branchTenGod: period.branchTenGod,
  };
}

function findOfficerPressure(chart: BaZiChart): string {
  const hits: string[] = [];
  for (const reading of chart.pillarReadings) {
    if (
      reading.stemTenGod === "正官" ||
      reading.stemTenGod === "七殺"
    ) {
      hits.push(`${reading.position}柱天干${reading.stem}${reading.stemTenGod}`);
    }
    for (const hidden of reading.hiddenStems) {
      if (hidden.tenGod === "正官" || hidden.tenGod === "七殺") {
        hits.push(`${reading.position}柱藏${hidden.stem}${hidden.tenGod}`);
      }
    }
  }
  if (hits.length >= 2) {
    return `官星压力（${hits.join("、")}）— 规则/外界期待/自我要求`;
  }
  if (hits.length === 1) return `官星：${hits[0]}`;
  return "无明透官星 — 压力可能来自比劫或财星结构";
}

function describeCreativeOutput(current: LuckPeriodSummary): string {
  const branchElement = BRANCH_ELEMENT[current.pillar.slice(-1) as never];
  const isOutputBranch =
    current.branchTenGod === "傷官" || current.branchTenGod === "食神";
  if (isOutputBranch) {
    return `当前${current.pillar}大运地支${current.branchTenGod}当旺 — 创意/表达在此运出口（大运${current.favorability}）`;
  }
  return `当前运 ${current.stemTenGod}/${current.branchTenGod}；地支五行 ${branchElement ?? "—"}`;
}

export function buildBaZiPeakSignals(chart: BaZiChart): BaZiPeakSignals {
  const luckPeriods = chart.luckCycles.periods.map((p) =>
    summarizeLuckPeriod(chart, p),
  );
  const age = chart.meta.currentAge;
  const current =
    chart.luckCycles.periods.find(
      (p) => age >= p.startAge && age <= p.endAge,
    ) ?? chart.luckCycles.periods[chart.luckCycles.periods.length - 1]!;
  const currentSummary = summarizeLuckPeriod(chart, current);
  const currentIndex = chart.luckCycles.periods.findIndex(
    (p) => p.startAge === current.startAge,
  );
  const next = chart.luckCycles.periods[currentIndex + 1];
  const nextSummary = next ? summarizeLuckPeriod(chart, next) : null;

  return {
    luckPeriods,
    officerNote: findOfficerPressure(chart),
    creativeOutputNote: describeCreativeOutput(currentSummary),
    currentPeriodAnalysis: `当前 ${currentSummary.pillar}（${currentSummary.ages}，${currentSummary.years}）· ${currentSummary.stemTenGod}/${currentSummary.branchTenGod} · ${currentSummary.favorability}`,
    nextPeriodAnalysis: nextSummary
      ? `下一运 ${nextSummary.pillar}（${nextSummary.ages}，${nextSummary.years}）· ${nextSummary.stemTenGod}/${nextSummary.branchTenGod} · ${nextSummary.favorability}`
      : "—",
  };
}

export function formatBaZiPeakSignals(signals: BaZiPeakSignals): string {
  const rows = signals.luckPeriods.map(
    (p) =>
      `  ${p.pillar} ${p.ages}（${p.years}）${p.favorability} · ${p.stemTenGod}/${p.branchTenGod}`,
  );
  return [
    `- 大运全表：`,
    ...rows,
    `- ${signals.officerNote}`,
    `- ${signals.creativeOutputNote}`,
    `- ${signals.currentPeriodAnalysis}`,
    `- ${signals.nextPeriodAnalysis}`,
  ].join("\n");
}
