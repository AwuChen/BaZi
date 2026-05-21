import type {
  Branch,
  CityRegionKey,
  CityTimezone,
  Element,
  FourPillars,
} from "@4n6h4x0r/stem-branch";
import {
  BRANCH_ELEMENT,
  CITIES,
  findNearestCity,
  getAlmanacFlags,
  getTravelingHorse,
  isClash,
  isHarmony,
  searchCities,
} from "@4n6h4x0r/stem-branch";
import type { NormalizedBirthInput } from "./resolve-birth-place.js";
import type { UsefulGodAnalysis, LuckPeriodReading } from "../types/chart.js";
import type { LocationAnalysis, ResidencyVerdict } from "../types/location.js";

type PillarPosition = "year" | "month" | "day" | "hour";

const BRANCH_DIRECTION: Record<Branch, string> = {
  子: "North",
  丑: "Northeast",
  寅: "Northeast",
  卯: "East",
  辰: "Southeast",
  巳: "Southeast",
  午: "South",
  未: "Southwest",
  申: "Southwest",
  酉: "West",
  戌: "Northwest",
  亥: "Northwest",
};

const ELEMENT_GEOGRAPHY: Record<
  Element,
  { traits: string[]; regionKeys: CityRegionKey[]; climate: string }
> = {
  水: {
    traits: ["coastal", "port cities", "river deltas", "humid climate"],
    regionKeys: ["oceania", "europe", "americas", "sea"],
    climate: "cool-wet / maritime",
  },
  木: {
    traits: ["eastern cities", "green suburbs", "growth hubs", "creative districts"],
    regionKeys: ["eastasia", "sea", "taiwan", "china"],
    climate: "temperate-green",
  },
  火: {
    traits: ["southern cities", "warm climate", "high energy metros", "sun belt"],
    regionKeys: ["sea", "americas", "middleeast", "africa"],
    climate: "warm-dry to tropical",
  },
  土: {
    traits: ["inland stable cities", "administrative centers", "suburban consolidation"],
    regionKeys: ["china", "taiwan", "hongkong", "eastasia"],
    climate: "continental / settled",
  },
  金: {
    traits: ["western finance hubs", "industrial cities", "structured urban cores"],
    regionKeys: ["europe", "americas", "eastasia"],
    climate: "dry-cool inland or finance coast",
  },
};

const REGION_LABEL: Record<CityRegionKey, string> = {
  china: "Mainland China",
  taiwan: "Taiwan",
  hongkong: "Hong Kong / Macau",
  sea: "Southeast Asia",
  eastasia: "East Asia (Japan / Korea)",
  southasia: "South Asia",
  middleeast: "Middle East",
  europe: "Europe",
  americas: "Americas",
  oceania: "Oceania",
  africa: "Africa",
};

function pillarBranches(pillars: FourPillars): Array<[PillarPosition, Branch]> {
  return [
    ["year", pillars.year.branch],
    ["month", pillars.month.branch],
    ["day", pillars.day.branch],
    ["hour", pillars.hour.branch],
  ];
}

function detectTravelingHorse(pillars: FourPillars): string[] {
  const signals: string[] = [];
  const entries = pillarBranches(pillars);

  for (const [source, label] of [
    [pillars.year.branch, "year"] as const,
    [pillars.day.branch, "day"] as const,
  ]) {
    const horse = getTravelingHorse(source);
    for (const [position, branch] of entries) {
      if (branch === horse) {
        signals.push(
          `Traveling Horse 驛馬 (${horse}) activated — ${position} pillar matches ${label}-branch horse`,
        );
      }
    }
  }

  return signals;
}

function resolveHometown(input: NormalizedBirthInput): CityTimezone {
  if (input.hometownResolved) {
    return {
      name: input.hometownResolved.name,
      nameEn: input.hometownResolved.nameEn,
      timezoneId: input.hometownResolved.timezone,
      longitude: input.hometownResolved.longitude,
      latitude: input.hometownResolved.latitude,
      region: input.hometownResolved.region,
    };
  }

  if (input.hometown?.nameEn) {
    const match = searchCities(input.hometown.nameEn).find(
      (city) =>
        city.nameEn.toLowerCase() === input.hometown!.nameEn.toLowerCase() ||
        city.name === input.hometown!.name,
    );
    if (match) return match;
  }

  const lat = input.latitude ?? 25;
  return findNearestCity(input.longitude, lat) ?? CITIES[0];
}

function scoreCity(
  city: CityTimezone,
  favoredElements: Element[],
  favoredDirections: string[],
  favoredRegions: CityRegionKey[],
  hometown: CityTimezone,
): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  for (const element of favoredElements) {
    const geo = ELEMENT_GEOGRAPHY[element];
    if (geo.regionKeys.includes(city.region)) {
      score += 3;
      reasons.push(`${element} useful god favors ${REGION_LABEL[city.region]}`);
    }
  }

  if (favoredRegions.includes(city.region)) {
    score += 2;
    reasons.push(`Region ${REGION_LABEL[city.region]} matches chart element geography`);
  }

  const bearing = bearingLabel(hometown.longitude, hometown.latitude, city.longitude, city.latitude);
  if (favoredDirections.some((direction) => bearing.includes(direction.split("-")[0] ?? direction))) {
    score += 2;
    reasons.push(`Lies ${bearing} of hometown — matches favored direction`);
  }

  if (city.region === hometown.region) {
    score -= 1;
  } else {
    score += 1;
    reasons.push("Different region from hometown — migration signal");
  }

  return { score, reasons: [...new Set(reasons)] };
}

function bearingLabel(
  fromLon: number,
  fromLat: number,
  toLon: number,
  toLat: number,
): string {
  const dLon = toLon - fromLon;
  const dLat = toLat - fromLat;
  const angle = (Math.atan2(dLon, dLat) * 180) / Math.PI;
  const normalized = (angle + 360) % 360;

  if (normalized >= 337.5 || normalized < 22.5) return "North";
  if (normalized < 67.5) return "Northeast";
  if (normalized < 112.5) return "East";
  if (normalized < 157.5) return "Southeast";
  if (normalized < 202.5) return "South";
  if (normalized < 247.5) return "Southwest";
  if (normalized < 292.5) return "West";
  return "Northwest";
}

function deriveResidencyVerdict(
  migrationScore: number,
  hometown: CityTimezone,
  topCity: CityTimezone,
  alignedPath: boolean,
): ResidencyVerdict {
  const sameRegion = topCity.region === hometown.region;

  if (migrationScore >= 4 && !sameRegion) {
    return alignedPath ? "relocate_abroad" : "relocate_abroad";
  }
  if (migrationScore >= 2 && sameRegion) {
    return "relocate_domestic";
  }
  if (migrationScore <= -1 && sameRegion) {
    return "stay_hometown";
  }
  if (migrationScore >= 1 && !sameRegion) {
    return "split_between";
  }
  return sameRegion ? "stay_hometown" : "relocate_domestic";
}

function verdictLabel(verdict: ResidencyVerdict, hometown: CityTimezone): string {
  switch (verdict) {
    case "stay_hometown":
      return `Likely remain rooted in or return to hometown region (${hometown.nameEn})`;
    case "relocate_domestic":
      return `Relocate within the same broad region — not hometown, but not fully abroad`;
    case "relocate_abroad":
      return `Relocate abroad — different country/region from hometown (${hometown.nameEn})`;
    case "split_between":
      return `Split base — hometown ties remain, but primary life centered elsewhere`;
  }
}

export function analyzeLocation(
  input: NormalizedBirthInput,
  pillars: FourPillars,
  dayMasterAnalysis: UsefulGodAnalysis,
  targetLuck: LuckPeriodReading,
  birthDate: Date,
  alignedPath = true,
): LocationAnalysis {
  const hometown = resolveHometown(input);
  const reasoning: string[] = [];
  let migrationScore = 0;

  reasoning.push(...detectTravelingHorse(pillars));
  migrationScore += reasoning.length * 2;

  const flags = getAlmanacFlags(birthDate);
  const travelFlags = flags.filter((flag) => flag.english === "Traveling Horse");
  for (const flag of travelFlags) {
    reasoning.push(`Birth-day Traveling Horse 驛馬 at ${flag.positions.join(", ")} pillar(s)`);
    migrationScore += 2;
  }

  if (isClash(pillars.year.branch, pillars.hour.branch)) {
    reasoning.push(
      `Year branch ${pillars.year.branch} clashes hour branch ${pillars.hour.branch} — classic leave-home / far-from-roots signal`,
    );
    migrationScore += 2;
  }

  if (isHarmony(pillars.year.branch, targetLuck.pillar.branch)) {
    reasoning.push(
      `Target-age luck branch ${targetLuck.pillar.branch} harmonizes year branch — pull back toward roots`,
    );
    migrationScore -= 1;
  } else if (isClash(pillars.year.branch, targetLuck.pillar.branch)) {
    reasoning.push(
      `Target-age luck branch ${targetLuck.pillar.branch} clashes year branch — migration window at target age`,
    );
    migrationScore += 3;
  }

  const usefulGod = dayMasterAnalysis.usefulGod;
  const tabooGod = dayMasterAnalysis.tabooGod;
  const favoredDirections = [
    BRANCH_DIRECTION[targetLuck.pillar.branch],
    directionFromElement(usefulGod),
  ].filter(Boolean);

  const geo = ELEMENT_GEOGRAPHY[usefulGod];
  reasoning.push(
    `Useful god ${usefulGod} (${geo.climate}) favors: ${geo.traits.join(", ")}`,
  );
  reasoning.push(`Taboo god ${tabooGod} — avoid environments dominated by ${ELEMENT_GEOGRAPHY[tabooGod].traits[0]}`);

  const hourDirection = BRANCH_DIRECTION[pillars.hour.branch];
  reasoning.push(`Hour pillar ${pillars.hour.branch} (${hourDirection}) indicates late-life settlement direction`);

  const scored = CITIES.map((city) => {
    const { score, reasons } = scoreCity(
      city,
      [usefulGod, BRANCH_ELEMENT[targetLuck.pillar.branch]],
      favoredDirections,
      geo.regionKeys,
      hometown,
    );
    return { city, score, reasons };
  })
    .filter((entry) => entry.city.nameEn !== hometown.nameEn || entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  const alternates = scored.slice(1, 4);

  if (!top) {
    throw new Error("No city candidates scored");
  }

  const verdict = deriveResidencyVerdict(
    migrationScore,
    hometown,
    top.city,
    alignedPath,
  );

  const stayNearHome = verdict === "stay_hometown" || verdict === "relocate_domestic";
  const primary = stayNearHome && top.city.region !== hometown.region
    ? scored.find((entry) => entry.city.region === hometown.region) ?? top
    : top;

  return {
    hometown: {
      name: hometown.name,
      nameEn: hometown.nameEn,
      region: hometown.region,
      regionLabel: REGION_LABEL[hometown.region],
      longitude: hometown.longitude,
      latitude: hometown.latitude,
    },
    verdict,
    verdictSummary: verdictLabel(verdict, hometown),
    confidence: migrationScore >= 4 ? "high" : migrationScore >= 2 ? "medium" : "low",
    migrationScore,
    favoredDirections: [...new Set(favoredDirections)],
    usefulGodGeography: geo.traits,
    hourPillarDirection: hourDirection,
    targetLuckDirection: BRANCH_DIRECTION[targetLuck.pillar.branch],
    reasoning,
    primaryCity: {
      name: primary.city.name,
      nameEn: primary.city.nameEn,
      region: primary.city.region,
      regionLabel: REGION_LABEL[primary.city.region],
      reasoning: primary.reasons,
    },
    alternateCities: alternates.map((entry) => ({
      name: entry.city.name,
      nameEn: entry.city.nameEn,
      region: entry.city.region,
      regionLabel: REGION_LABEL[entry.city.region],
      reasoning: entry.reasons,
    })),
  };
}

function directionFromElement(element: Element): string {
  switch (element) {
    case "水":
      return "North";
    case "木":
      return "East";
    case "火":
      return "South";
    case "金":
      return "West";
    case "土":
      return "Southwest";
  }
}

export function formatLocationAnalysis(location: LocationAnalysis): string {
  return [
    "=== Location & Residency Analysis (方位 · 驛馬) ===",
    `Hometown reference: ${location.hometown.nameEn} (${location.hometown.regionLabel})`,
    `Verdict: ${location.verdictSummary}`,
    `Confidence: ${location.confidence} (migration score ${location.migrationScore})`,
    `Favored directions: ${location.favoredDirections.join(", ")}`,
    `Useful-god geography: ${location.usefulGodGeography.join(", ")}`,
    `Hour pillar settlement direction: ${location.hourPillarDirection}`,
    `Target-age luck direction: ${location.targetLuckDirection}`,
    "",
    "Chart signals:",
    ...location.reasoning.map((line) => `- ${line}`),
    "",
    `Primary predicted city: ${location.primaryCity.nameEn} (${location.primaryCity.regionLabel})`,
    ...location.primaryCity.reasoning.map((line) => `  → ${line}`),
    "",
    "Alternate cities:",
    ...location.alternateCities.map(
      (city) =>
        `- ${city.nameEn} (${city.regionLabel}): ${city.reasoning.slice(0, 2).join("; ")}`,
    ),
  ].join("\n");
}
