import {
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  getAlmanacFlags,
  getTenRelation,
  isClash,
  isHarmony,
  type FourPillars,
  type MajorLuckPeriod,
  type TenRelation,
} from "@4n6h4x0r/stem-branch";
import type { BirthInput, TargetAgeSpec } from "../types/birth-input.js";
import type {
  AlmanacStarReading,
  BaZiChart,
  LuckPeriodReading,
} from "../types/chart.js";
import {
  ELEMENT_ENGLISH,
  TEN_GOD_ENGLISH,
  tenGodCategory,
} from "./constants.js";
import {
  analyzeDayMaster,
  branchTenGod,
  buildPillarReadings,
  normalizeElementPercentages,
  scoreElementBalance,
  summarizeUsefulGods,
} from "./day-master-analysis.js";
import {
  calculateAge,
  computeFourPillarsForBirth,
  computeMajorLuckForBirth,
  resolveBirthDateTime,
  resolveTargetAge,
  targetCalendarYear,
} from "./datetime.js";
import { analyzeLocation, formatLocationAnalysis } from "./location-analysis.js";
import { normalizeBirthInput } from "./resolve-birth-place.js";

function findTargetLuckPeriod(
  periods: MajorLuckPeriod[],
  targetAge: number,
): MajorLuckPeriod {
  const match = periods.find(
    (period) => targetAge >= period.startAge && targetAge <= period.endAge,
  );

  if (!match) {
    return periods[periods.length - 1];
  }

  return match;
}

function analyzeLuckPeriod(
  pillars: FourPillars,
  period: MajorLuckPeriod,
  dayMasterElement: ReturnType<typeof analyzeDayMaster>["dayMasterElement"],
  analysis: ReturnType<typeof analyzeDayMaster>,
): LuckPeriodReading {
  const dayStem = pillars.day.stem;
  const stemTenGod = getTenRelation(dayStem, period.pillar.stem);
  const branchTenGodValue = branchTenGod(dayStem, period.pillar.branch);

  const stemElement = STEM_ELEMENT[period.pillar.stem];
  const branchElement = BRANCH_ELEMENT[period.pillar.branch];

  const stemFavorable = analysis.favorableTenGods.includes(stemTenGod);
  const branchFavorable = analysis.favorableTenGods.includes(branchTenGodValue);
  const stemUnfavorable = analysis.unfavorableTenGods.includes(stemTenGod);
  const branchUnfavorable = analysis.unfavorableTenGods.includes(branchTenGodValue);

  let favorability: LuckPeriodReading["favorability"] = "neutral";
  if ((stemFavorable && !branchUnfavorable) || (branchFavorable && !stemUnfavorable)) {
    favorability = "favorable";
  } else if (stemUnfavorable && branchUnfavorable) {
    favorability = "unfavorable";
  } else if (stemUnfavorable || branchUnfavorable) {
    favorability = "unfavorable";
  } else if (stemFavorable || branchFavorable) {
    favorability = "favorable";
  }

  const natalBranches = [
    pillars.year.branch,
    pillars.month.branch,
    pillars.day.branch,
    pillars.hour.branch,
  ];

  const clashes: string[] = [];
  const harmonies: string[] = [];

  for (const branch of natalBranches) {
    if (isClash(branch, period.pillar.branch)) {
      clashes.push(`Luck branch ${period.pillar.branch} clashes natal ${branch}`);
    }
    if (isHarmony(branch, period.pillar.branch)) {
      harmonies.push(`Luck branch ${period.pillar.branch} harmonizes natal ${branch}`);
    }
  }

  const themes = buildLuckThemes(stemTenGod, branchTenGodValue, favorability);

  return {
    pillar: period.pillar,
    startAge: period.startAge,
    endAge: period.endAge,
    stemTenGod,
    branchTenGod: branchTenGodValue,
    favorability,
    themes,
    clashes,
    harmonies,
  };
}

function buildLuckThemes(
  stemTenGod: TenRelation,
  branchTenGod: TenRelation,
  favorability: LuckPeriodReading["favorability"],
): string[] {
  const themes: string[] = [];
  const stemCategory = tenGodCategory(stemTenGod);
  const branchCategory = tenGodCategory(branchTenGod);

  const categoryTheme: Record<string, string> = {
    companion: "Peer networks, partnerships, and self-direction",
    output: "Creative expression, visibility, and skill monetization",
    wealth: "Material resources, business opportunities, and practical results",
    officer: "Career structure, authority, discipline, and public responsibility",
    resource: "Learning, mentorship, recovery, and inner consolidation",
  };

  themes.push(categoryTheme[stemCategory]);
  if (stemCategory !== branchCategory) {
    themes.push(categoryTheme[branchCategory]);
  }

  if (favorability === "favorable") {
    themes.push("This luck cycle supports the chart's useful god direction.");
  } else if (favorability === "unfavorable") {
    themes.push("This luck cycle amplifies taboo-god pressure and demands careful choices.");
  } else {
    themes.push("Mixed signals — outcomes depend heavily on personal alignment.");
  }

  return themes;
}

function buildAlmanacStars(date: Date): AlmanacStarReading[] {
  return getAlmanacFlags(date).map((flag) => ({
    name: flag.name,
    english: flag.english,
    auspicious: flag.auspicious,
    category: flag.category,
    positions: flag.positions,
  }));
}

function formatPillarSummary(chart: Omit<BaZiChart, "chartSummary">): string {
  const lines = chart.pillarReadings.map((reading) => {
    const hidden = reading.hiddenStems
      .map((item) => `${item.stem}(${item.tenGod})`)
      .join(", ");

    return [
      `${reading.position.toUpperCase()}: ${reading.stemBranch}`,
      `  Stem: ${reading.stem} ${reading.stemElement} — ${reading.position === "day" ? "Day Master" : TEN_GOD_ENGLISH[reading.stemTenGod as keyof typeof TEN_GOD_ENGLISH]}`,
      `  Branch: ${reading.branch} ${reading.branchElement}; hidden: ${hidden}`,
      `  Life stage: ${reading.lifeStage}; Nayin: ${reading.nayin}`,
    ].join("\n");
  });

  const elementLine = chart.elementBalance
    .map((entry) => `${ELEMENT_ENGLISH[entry.element]} ${entry.percentage}%`)
    .join(" | ");

  const luck = chart.luckCycles.targetPeriod;

  return [
    "=== Four Pillars (四柱八字) ===",
    ...lines,
    "",
    summarizeUsefulGods(chart.dayMasterAnalysis),
    "",
    `Element balance: ${elementLine}`,
    "",
    "=== Major Luck at Target Age (大运) ===",
    `Period: ${luck.pillar.stemBranch} (ages ${luck.startAge}-${luck.endAge})`,
    `Stem ten god: ${TEN_GOD_ENGLISH[luck.stemTenGod]}`,
    `Branch ten god: ${TEN_GOD_ENGLISH[luck.branchTenGod]}`,
    `Favorability: ${luck.favorability}`,
    `Themes: ${luck.themes.join("; ")}`,
    luck.clashes.length ? `Clashes: ${luck.clashes.join("; ")}` : "",
    luck.harmonies.length ? `Harmonies: ${luck.harmonies.join("; ")}` : "",
    "",
    "=== Notable Stars (神煞) ===",
    chart.almanacStars
      .slice(0, 12)
      .map((star) => `${star.name} (${star.english}) — ${star.auspicious ? "auspicious" : "challenging"}`)
      .join("\n"),
    "",
    formatLocationAnalysis(chart.locationAnalysis),
  ]
    .filter(Boolean)
    .join("\n");
}

export function generateBaZiChart(
  input: BirthInput,
  targetAgeSpec: TargetAgeSpec = { mode: "years_ahead", years: 40 },
): BaZiChart {
  const normalized = normalizeBirthInput(input);
  const resolved = resolveBirthDateTime(normalized);
  const pillars = computeFourPillarsForBirth(resolved.trueSolarDate);
  const pillarReadings = buildPillarReadings(pillars);
  const elementBalance = normalizeElementPercentages(
    scoreElementBalance(pillars, pillarReadings),
  );
  const dayMasterAnalysis = analyzeDayMaster(pillars, pillarReadings, elementBalance);

  const majorLuck = computeMajorLuckForBirth(resolved.trueSolarDate, normalized.gender);
  const currentAge = calculateAge(resolved.utcDate);
  const targetAge = resolveTargetAge(resolved.utcDate, targetAgeSpec);
  const targetYear = targetCalendarYear(resolved.utcDate, targetAge);

  const targetRawPeriod = findTargetLuckPeriod(majorLuck.periods, targetAge);
  const targetPeriod = analyzeLuckPeriod(
    pillars,
    targetRawPeriod,
    dayMasterAnalysis.dayMasterElement,
    dayMasterAnalysis,
  );

  const luckPeriods = majorLuck.periods.map((period) =>
    analyzeLuckPeriod(
      pillars,
      period,
      dayMasterAnalysis.dayMasterElement,
      dayMasterAnalysis,
    ),
  );

  const locationAnalysis = analyzeLocation(
    normalized,
    pillars,
    dayMasterAnalysis,
    targetPeriod,
    resolved.pillarDate,
  );

  const chartWithoutSummary: Omit<BaZiChart, "chartSummary"> = {
    meta: {
      birthLocal: resolved.localIso,
      birthUtc: resolved.utcDate.toISOString(),
      trueSolarTime: resolved.trueSolarDate.toISOString(),
      birthPlace: normalized.birthPlaceResolved.nameEn,
      timezone: resolved.timezone,
      longitude: resolved.longitude,
      latitude: normalized.latitude,
      gender: normalized.gender,
      currentAge,
      targetAge,
      targetYear,
    },
    pillars,
    pillarReadings,
    dayMasterAnalysis,
    elementBalance,
    luckCycles: {
      direction: majorLuck.direction,
      startAge: majorLuck.startAge,
      periods: luckPeriods,
      targetPeriod,
    },
    almanacStars: buildAlmanacStars(resolved.trueSolarDate),
    locationAnalysis,
  };

  return {
    ...chartWithoutSummary,
    chartSummary: formatPillarSummary(chartWithoutSummary),
  };
}

export function generateBaZiChartJson(
  input: BirthInput,
  targetAgeSpec?: TargetAgeSpec,
): string {
  return JSON.stringify(generateBaZiChart(input, targetAgeSpec), null, 2);
}
