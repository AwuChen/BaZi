import {
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  getHiddenStems,
  getLifeStage,
  getStrength,
  getTenRelation,
  getTenRelationForBranch,
  getCycleElement,
  makeStemBranch,
  type Branch,
  type Element,
  type FourPillars,
  type Stem,
  type TenRelation,
} from "@4n6h4x0r/stem-branch";
import type {
  DayMasterStrength,
  ElementScore,
  PillarPosition,
  PillarReading,
  UsefulGodAnalysis,
} from "../types/chart.js";
import {
  controllingElement,
  drainingElement,
  elementConquers,
  elementGenerates,
  favorableElementsForStrength,
  supportingElement,
  tabooElementsForStrength,
  tenGodsForElements,
} from "./constants.js";

const PILLAR_POSITIONS: PillarPosition[] = ["year", "month", "day", "hour"];

const STRENGTH_WEIGHT: Record<string, number> = {
  旺: 3,
  相: 2,
  休: 0,
  囚: -1,
  死: -2,
};

function pillarEntries(pillars: FourPillars): Array<[PillarPosition, Stem, Branch]> {
  return PILLAR_POSITIONS.map((position) => [
    position,
    pillars[position].stem,
    pillars[position].branch,
  ]);
}

export function buildPillarReadings(
  pillars: FourPillars,
): PillarReading[] {
  const dayStem = pillars.day.stem;

  return pillarEntries(pillars).map(([position, stem, branch]) => {
    const hiddenStems = getHiddenStems(branch).map((hidden) => ({
      stem: hidden.stem,
      proportion: hidden.proportion,
      element: STEM_ELEMENT[hidden.stem],
      tenGod: getTenRelation(dayStem, hidden.stem),
    }));

    return {
      position,
      stem,
      branch,
      stemBranch: makeStemBranch(stem, branch),
      stemElement: STEM_ELEMENT[stem],
      branchElement: BRANCH_ELEMENT[branch],
      stemTenGod:
        position === "day"
          ? ("日主" as TenRelation)
          : getTenRelation(dayStem, stem),
      hiddenStems,
      lifeStage: getLifeStage(dayStem, branch),
      nayin: getCycleElement(makeStemBranch(stem, branch)),
    };
  });
}

export function scoreElementBalance(
  pillars: FourPillars,
  readings: PillarReading[],
): ElementScore[] {
  const monthBranch = pillars.month.branch;
  const scores = new Map<Element, ElementScore>();

  for (const element of ["木", "火", "土", "金", "水"] as Element[]) {
    scores.set(element, { element, score: 0, percentage: 0, sources: [] });
  }

  for (const reading of readings) {
    const stemWeight = reading.position === "month" ? 1.2 : 1;
    const branchWeight = reading.position === "month" ? 1.5 : 1;
    const seasonal = getStrength(reading.stemElement, monthBranch);
    const branchSeasonal = getStrength(reading.branchElement, monthBranch);

    const stemScore =
      stemWeight * (1 + (STRENGTH_WEIGHT[seasonal.label] ?? 0) * 0.15);
    const branchScore =
      branchWeight * (1 + (STRENGTH_WEIGHT[branchSeasonal.label] ?? 0) * 0.15);

    const stemEntry = scores.get(reading.stemElement)!;
    stemEntry.score += stemScore;
    stemEntry.sources.push(`${reading.position} stem ${reading.stem}`);

    const branchEntry = scores.get(reading.branchElement)!;
    branchEntry.score += branchScore * 0.8;
    branchEntry.sources.push(`${reading.position} branch ${reading.branch}`);

    for (const hidden of reading.hiddenStems) {
      const hiddenSeasonal = getStrength(hidden.element, monthBranch);
      const hiddenScore =
        hidden.proportion *
        (1 + (STRENGTH_WEIGHT[hiddenSeasonal.label] ?? 0) * 0.1);
      const hiddenEntry = scores.get(hidden.element)!;
      hiddenEntry.score += hiddenScore * 0.6;
      hiddenEntry.sources.push(
        `${reading.position} hidden ${hidden.stem} (${hidden.tenGod})`,
      );
    }
  }

  return [...scores.values()]
    .map((entry) => ({ ...entry, percentage: 0 }))
    .sort((a, b) => b.score - a.score);
}

export function normalizeElementPercentages(
  balance: ElementScore[],
): ElementScore[] {
  const total = balance.reduce((sum, entry) => sum + entry.score, 0);
  if (total <= 0) {
    return balance;
  }

  return balance.map((entry) => ({
    ...entry,
    percentage: Math.round((entry.score / total) * 100),
  }));
}

export function analyzeDayMaster(
  pillars: FourPillars,
  readings: PillarReading[],
  elementBalance: ElementScore[],
): UsefulGodAnalysis {
  const dayStem = pillars.day.stem;
  const dayMasterElement = STEM_ELEMENT[dayStem];
  const monthBranch = pillars.month.branch;
  const seasonal = getStrength(dayMasterElement, monthBranch);

  const supportScore = elementBalance
    .filter(
      (entry) =>
        entry.element === dayMasterElement ||
        elementGenerates(entry.element, dayMasterElement),
    )
    .reduce((sum, entry) => sum + entry.score, 0);

  const drainScore = elementBalance
    .filter(
      (entry) =>
        elementGenerates(dayMasterElement, entry.element) ||
        elementConquers(dayMasterElement, entry.element) ||
        elementConquers(entry.element, dayMasterElement),
    )
    .reduce((sum, entry) => sum + entry.score, 0);

  const reasons: string[] = [];
  let strengthScore = 0;

  if (["旺", "相"].includes(seasonal.label)) {
    strengthScore += 2;
    reasons.push(
      `Day master ${dayMasterElement} is ${seasonal.label} (in season) in month branch ${monthBranch}`,
    );
  } else if (["囚", "死"].includes(seasonal.label)) {
    strengthScore -= 2;
    reasons.push(
      `Day master ${dayMasterElement} is ${seasonal.label} (out of season) in month branch ${monthBranch}`,
    );
  } else {
    reasons.push(
      `Day master ${dayMasterElement} is ${seasonal.label} relative to month branch ${monthBranch}`,
    );
  }

  const companionSupport = readings
    .filter((reading) =>
      ["比肩", "劫財", "偏印", "正印"].includes(
        reading.position === "day" ? "" : reading.stemTenGod,
      ),
    )
    .length;

  const officerWealthDrain = readings
    .filter((reading) =>
      ["七殺", "正官", "偏財", "正財", "食神", "傷官"].includes(
        reading.position === "day" ? "" : reading.stemTenGod,
      ),
    )
    .length;

  strengthScore += companionSupport - officerWealthDrain * 0.5;
  strengthScore += (supportScore - drainScore) * 0.2;

  const monthStemTenGod = readings.find((r) => r.position === "month")?.stemTenGod;
  if (
    ["囚", "死"].includes(seasonal.label) &&
    monthStemTenGod &&
    ["七殺", "正官"].includes(monthStemTenGod)
  ) {
    strengthScore -= 2;
    reasons.push(
      `Month pillar ${monthStemTenGod} while day master is ${seasonal.label} — classic weak-day-master signal`,
    );
  }

  if (companionSupport > 0) {
    reasons.push(`Found ${companionSupport} supporting stem(s) (比劫/印) in chart`);
  }
  if (officerWealthDrain > 0) {
    reasons.push(
      `Found ${officerWealthDrain} draining stem(s) (财官/食伤) in chart`,
    );
  }

  let strength: DayMasterStrength = "balanced";
  if (strengthScore >= 1.5) {
    strength = "strong";
  } else if (strengthScore <= -1.5) {
    strength = "weak";
  }

  const favorableElements = favorableElementsForStrength(strength, dayMasterElement);
  const tabooElements = tabooElementsForStrength(strength, dayMasterElement);

  const usefulGod = pickPrimaryElement(favorableElements, elementBalance);
  const tabooGod = pickPrimaryElement(tabooElements, elementBalance, true);

  const usefulGodReason =
    strength === "strong"
      ? "Strong day master needs draining, output, and controlled challenge (泄耗克)."
      : strength === "weak"
        ? "Weak day master needs support and companionship (生扶)."
        : "Balanced chart benefits from gentle support while keeping flow open.";

  const tabooGodReason =
    strength === "strong"
      ? "Excess support or same-element reinforcement can make the strong chart rigid or overbearing."
      : strength === "weak"
        ? "Excessive drain, pressure, or competition can overwhelm a weak day master."
        : "Extremes in either direction can destabilize a balanced chart.";

  return {
    dayMaster: dayStem,
    dayMasterElement,
    strength,
    strengthReasons: reasons,
    usefulGod,
    usefulGodReason,
    tabooGod,
    tabooGodReason,
    favorableTenGods: tenGodsForElements(dayMasterElement, favorableElements),
    unfavorableTenGods: tenGodsForElements(dayMasterElement, tabooElements),
  };
}

function pickPrimaryElement(
  candidates: Element[],
  balance: ElementScore[],
  pickWeakest = false,
): Element {
  const ranked = candidates
    .map((element) => balance.find((entry) => entry.element === element))
    .filter((entry): entry is ElementScore => Boolean(entry))
    .sort((a, b) => (pickWeakest ? a.score - b.score : b.score - a.score));

  return ranked[0]?.element ?? candidates[0];
}

export function summarizeUsefulGods(analysis: UsefulGodAnalysis): string {
  const support = supportingElement(analysis.dayMasterElement);
  const drain = drainingElement(analysis.dayMasterElement);
  const control = controllingElement(analysis.dayMasterElement);

  return [
    `Day Master: ${analysis.dayMaster} (${analysis.dayMasterElement}) — ${analysis.strength}`,
    `Useful God (用神): ${analysis.usefulGod} — ${analysis.usefulGodReason}`,
    `Taboo God (忌神): ${analysis.tabooGod} — ${analysis.tabooGodReason}`,
    `Support element: ${support}; Output element: ${drain}; Control element: ${control}`,
    `Favorable ten gods: ${analysis.favorableTenGods.join(", ")}`,
    `Unfavorable ten gods: ${analysis.unfavorableTenGods.join(", ")}`,
  ].join("\n");
}

export function branchTenGod(dayStem: Stem, branch: Branch): TenRelation {
  return getTenRelationForBranch(dayStem, branch);
}
