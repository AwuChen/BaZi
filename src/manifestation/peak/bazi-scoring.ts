import {
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  type Element,
} from "@4n6h4x0r/stem-branch";
import type { BaZiChart, LuckPeriodReading } from "../../types/chart.js";
import { peakCalendarYear } from "../../bazi/report-extras.js";

const ELEMENT_ZH: Record<Element, string> = {
  木: "木",
  火: "火",
  土: "土",
  金: "金",
  水: "水",
};

export function periodScore(
  chart: BaZiChart,
  period: LuckPeriodReading,
): { score: number; reasons: string[] } {
  const useful = chart.dayMasterAnalysis.usefulGod;
  const stemEl = STEM_ELEMENT[period.pillar.stem];
  const branchEl = BRANCH_ELEMENT[period.pillar.branch];
  const reasons: string[] = [];
  let score = 0;

  if (period.favorability === "favorable") {
    score += 3;
    reasons.push("用神大运：大运五行与命局用神/喜神同向");
  } else if (period.favorability === "neutral") {
    score += 1;
  }

  if (stemEl === useful || branchEl === useful) {
    score += 2;
    reasons.push(`用神五行${ELEMENT_ZH[useful]}在此运得气`);
  }

  const wealthGods = ["正財", "偏財"];
  const officerGods = ["正官", "七殺"];
  const hasWealth =
    wealthGods.includes(period.stemTenGod) ||
    wealthGods.includes(period.branchTenGod);
  const hasOfficer =
    officerGods.includes(period.stemTenGod) ||
    officerGods.includes(period.branchTenGod);

  if (hasWealth && hasOfficer) {
    score += 3;
    reasons.push("财官两旺：财星与官星同运有力");
  } else if (hasWealth || hasOfficer) {
    score += 1;
    reasons.push(hasWealth ? "财星当运" : "官星当运");
  }

  const outputGods = ["食神", "傷官"];
  if (
    outputGods.includes(period.stemTenGod) ||
    outputGods.includes(period.branchTenGod)
  ) {
    score += 1;
    reasons.push("食伤当运：创意/表达维度激活");
  }

  if (period.clashes.length === 0) {
    score += 1;
    reasons.push("无严重刑冲：大运地支与命局无冲");
  } else {
    reasons.push(`注意：${period.clashes.slice(0, 2).join("；")}`);
  }

  return { score, reasons };
}

export function findPeakYearInPeriod(
  chart: BaZiChart,
  period: LuckPeriodReading,
): { peakAge: number; peakYear: number } {
  const birthYear = Number(chart.meta.birthLocal.slice(0, 4));
  const goldenStart =
    period.startAge + Math.max(1, Math.round((period.endAge - period.startAge) * 0.2));
  const goldenEnd = Math.min(
    period.endAge,
    goldenStart + Math.min(6, Math.round((period.endAge - period.startAge) * 0.4)),
  );

  let bestAge = Math.round((goldenStart + goldenEnd) / 2);
  let bestScore = -1;

  for (let age = goldenStart; age <= goldenEnd; age++) {
    const year = birthYear + age;
    const branchIndex = ((year - 1984) % 12 + 12) % 12;
    const branchNames = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
    const yearBranch = branchNames[branchIndex]!;
    let score = 0;

    const branchGod = period.branchTenGod;
    if (branchGod === "傷官" || branchGod === "食神") score += 2;
    if (period.favorability === "favorable") score += 1;

    const branchEl = BRANCH_ELEMENT[yearBranch as never];
    if (branchEl === chart.dayMasterAnalysis.usefulGod) score += 2;

    if (score > bestScore) {
      bestScore = score;
      bestAge = age;
    }
  }

  return {
    peakAge: bestAge,
    peakYear: peakCalendarYear(chart, bestAge),
  };
}
