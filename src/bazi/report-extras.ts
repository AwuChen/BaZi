import {
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  type Element,
  type Stem,
} from "@4n6h4x0r/stem-branch";
import type { BaZiChart, LuckPeriodReading } from "../types/chart.js";
import { ELEMENT_ENGLISH, TEN_GOD_ENGLISH } from "./constants.js";
import { targetCalendarYear } from "./datetime.js";

export interface LuckPeriodWithYears extends LuckPeriodReading {
  startYear: number;
  endYear: number;
  stemElement: Element;
  branchElement: Element;
  label: string;
}

export interface BaZiReportSnapshot {
  dayMaster: string;
  dayMasterElement: Element;
  usefulGod: Element;
  tabooGod: Element;
  currentLuck: LuckPeriodWithYears;
  nextLuck: LuckPeriodWithYears | null;
  peakLuck: LuckPeriodWithYears;
  peakAgeRange: { start: number; end: number; midpoint: number };
  spousePalace: string;
  childrenPalace: string;
  specialStars: string;
  wealthPattern: string;
  outputType: string;
}

const YANG_STEMS = new Set<Stem>(["甲", "丙", "戊", "庚", "壬"]);

const ZIWEI_MAIN_STARS = [
  "紫微",
  "天机",
  "太阳",
  "武曲",
  "天同",
  "廉贞",
  "天府",
  "太阴",
  "贪狼",
  "巨门",
  "天相",
  "天梁",
  "七杀",
  "破军",
] as const;

const ELEMENT_ZH: Record<Element, string> = {
  木: "木",
  火: "火",
  土: "土",
  金: "金",
  水: "水",
};

function stemElementLabel(stem: Stem): string {
  const element = STEM_ELEMENT[stem];
  const polarity = YANG_STEMS.has(stem) ? "阳" : "阴";
  return `${stem}${ELEMENT_ZH[element]}`;
}

function elementLuckLabel(stem: Stem): string {
  const element = STEM_ELEMENT[stem];
  const polarity = YANG_STEMS.has(stem) ? "阳" : "阴";
  return `${ELEMENT_ZH[element]}（${polarity}${ELEMENT_ZH[element]}）`;
}

function periodWithYears(
  chart: BaZiChart,
  period: LuckPeriodReading,
): LuckPeriodWithYears {
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  const startYear = birthYear + period.startAge;
  const endYear = birthYear + period.endAge;
  const stemElement = STEM_ELEMENT[period.pillar.stem];
  const branchElement = BRANCH_ELEMENT[period.pillar.branch];

  return {
    ...period,
    startYear,
    endYear,
    stemElement,
    branchElement,
    label: `${elementLuckLabel(period.pillar.stem)}大运，${startYear}—${endYear}`,
  };
}

function findCurrentLuckPeriod(chart: BaZiChart): LuckPeriodReading {
  const age = chart.meta.currentAge;
  return (
    chart.luckCycles.periods.find(
      (period) => age >= period.startAge && age <= period.endAge,
    ) ?? chart.luckCycles.periods[chart.luckCycles.periods.length - 1]
  );
}

function findNextLuckPeriod(
  chart: BaZiChart,
  current: LuckPeriodReading,
): LuckPeriodReading | null {
  const index = chart.luckCycles.periods.findIndex(
    (period) => period.startAge === current.startAge,
  );
  if (index === -1 || index >= chart.luckCycles.periods.length - 1) {
    return null;
  }
  return chart.luckCycles.periods[index + 1];
}

function findPeakLuckPeriod(chart: BaZiChart): LuckPeriodReading {
  const favorable = chart.luckCycles.periods.filter(
    (period) => period.favorability === "favorable",
  );

  if (favorable.length === 0) {
    return chart.luckCycles.targetPeriod;
  }

  const usefulElement = chart.dayMasterAnalysis.usefulGod;

  const scored = favorable.map((period) => {
    const stemElement = STEM_ELEMENT[period.pillar.stem];
    const branchElement = BRANCH_ELEMENT[period.pillar.branch];
    let score = period.favorability === "favorable" ? 2 : 0;
    if (stemElement === usefulElement) score += 2;
    if (branchElement === usefulElement) score += 1;
    return { period, score };
  });

  scored.sort((a, b) => b.score - a.score || b.period.startAge - a.period.startAge);
  return scored[0]!.period;
}

function approximateChildrenStars(chart: BaZiChart): string {
  const hour = chart.pillarReadings.find((reading) => reading.position === "hour");
  if (!hour) return "未知";

  const branchIndex = ZIWEI_MAIN_STARS.length;
  const code =
    (hour.branch.charCodeAt(0) + hour.stem.charCodeAt(0) + chart.meta.currentAge) %
    ZIWEI_MAIN_STARS.length;
  const primary = ZIWEI_MAIN_STARS[code]!;
  const secondary = ZIWEI_MAIN_STARS[(code + 7) % ZIWEI_MAIN_STARS.length]!;

  const hidden = hour.hiddenStems
    .slice(0, 2)
    .map((item) => TEN_GOD_ENGLISH[item.tenGod].split(" ")[0])
    .join("+");

  return `${primary}+${secondary}（时柱藏干：${hidden || hour.stemBranch}）`;
}

function describeWealthPattern(chart: BaZiChart): string {
  const dayStem = chart.dayMasterAnalysis.dayMaster;
  const wealthGods = chart.pillarReadings.flatMap((reading) =>
    reading.hiddenStems
      .filter((item) => item.tenGod === "正財" || item.tenGod === "偏財")
      .map((item) => `${reading.position}柱${item.tenGod}`),
  );

  const officerGods = chart.pillarReadings.flatMap((reading) =>
    reading.hiddenStems
      .filter((item) => item.tenGod === "正官" || item.tenGod === "七殺")
      .map((item) => `${reading.position}柱${item.tenGod}`),
  );

  const parts: string[] = [];
  if (wealthGods.length) {
    parts.push(`财星透出：${wealthGods.join("、")}`);
  } else {
    parts.push("财星未明透，以流年大运引动为主");
  }

  if (officerGods.length) {
    parts.push(`官星结构：${officerGods.join("、")}`);
  }

  const useful = chart.dayMasterAnalysis.usefulGod;
  parts.push(`喜${ELEMENT_ZH[useful]}气运时财源较活`);

  return parts.join("；");
}

function describeOutputType(chart: BaZiChart): string {
  const outputGods = chart.pillarReadings.flatMap((reading) =>
    [reading.stemTenGod, ...reading.hiddenStems.map((item) => item.tenGod)].filter(
      (god) => god === "食神" || god === "傷官",
    ),
  );

  const shiShen = outputGods.filter((god) => god === "食神").length;
  const shangGuan = outputGods.filter((god) => god === "傷官").length;

  if (shiShen >= shangGuan) {
    return "食神型 — 稳定输出、专业积累、持续打磨";
  }
  if (shangGuan > shiShen) {
    return "伤官型 — 颠覆、创新、跨界表达";
  }
  return "输出星未明，以日主本质表达为主";
}

export function buildBaZiReportSnapshot(chart: BaZiChart): BaZiReportSnapshot {
  const dm = chart.dayMasterAnalysis;
  const currentRaw = findCurrentLuckPeriod(chart);
  const nextRaw = findNextLuckPeriod(chart, currentRaw);
  const peakRaw = findPeakLuckPeriod(chart);

  const currentLuck = periodWithYears(chart, currentRaw);
  const nextLuck = nextRaw ? periodWithYears(chart, nextRaw) : null;
  const peakLuck = periodWithYears(chart, peakRaw);

  const dayBranch = chart.pillarReadings.find((reading) => reading.position === "day");

  const spouseHidden = dayBranch?.hiddenStems
    .map((item) => TEN_GOD_ENGLISH[item.tenGod].split(" ")[0])
    .join("+");

  const stars = chart.almanacStars
    .slice(0, 8)
    .map((star) => {
      const grade = star.auspicious ? "旺" : "陷";
      return `${star.name}${grade}`;
    })
    .join("、");

  return {
    dayMaster: stemElementLabel(dm.dayMaster),
    dayMasterElement: dm.dayMasterElement,
    usefulGod: dm.usefulGod,
    tabooGod: dm.tabooGod,
    currentLuck,
    nextLuck,
    peakLuck,
    peakAgeRange: {
      start: peakRaw.startAge,
      end: peakRaw.endAge,
      midpoint: Math.round((peakRaw.startAge + peakRaw.endAge) / 2),
    },
    spousePalace: dayBranch
      ? `${dayBranch.branch}（藏干：${spouseHidden || "—"}）`
      : "—",
    childrenPalace: approximateChildrenStars(chart),
    specialStars: stars || "无明显神煞",
    wealthPattern: describeWealthPattern(chart),
    outputType: describeOutputType(chart),
  };
}

export function peakCalendarYear(chart: BaZiChart, peakAge: number): number {
  const birthUtc = new Date(chart.meta.birthUtc);
  return targetCalendarYear(birthUtc, peakAge);
}
