import { calculateChart } from "celestine";
import type { BirthInput } from "../../types/birth-input.js";
import { normalizeBirthInput } from "../../bazi/resolve-birth-place.js";
import { getUtcOffsetHours } from "../../western/timezone-offset.js";
import type { SystemPeakWindow } from "../types.js";

const PERSONAL_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars"] as const;

function angularDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function aspectType(deg: number): "conjunction" | "opposition" | null {
  if (deg <= 8) return "conjunction";
  if (Math.abs(deg - 180) <= 8) return "opposition";
  return null;
}

function houseForLongitude(
  longitude: number,
  cusps: Array<{ longitude: number }>,
): number {
  const normalized = ((longitude % 360) + 360) % 360;
  for (let house = 1; house <= 12; house++) {
    const start = cusps[house - 1]!.longitude;
    const end = cusps[house % 12]!.longitude;
    if (start <= end) {
      if (normalized >= start && normalized < end) return house;
    } else if (normalized >= start || normalized < end) {
      return house;
    }
  }
  return 1;
}

interface Milestone {
  age: number;
  weight: number;
  label: string;
}

function buildLifeMilestones(currentAge: number): Milestone[] {
  const fixed: Milestone[] = [
    { age: 29, weight: 2, label: "土星第一次回归 — 人生结构确立" },
    { age: 42, weight: 3, label: "天王星对分相 — 真实性觉醒" },
    { age: 58, weight: 2, label: "土星第二次回归 — 智慧型全盛" },
  ];
  const jupiter: Milestone[] = [];
  for (let age = 12; age <= 96; age += 12) {
    jupiter.push({
      age,
      weight: 1,
      label: `木星回归（${age}岁）— 扩张周期`,
    });
  }
  return [...fixed, ...jupiter].filter((m) => m.age >= currentAge - 2);
}

function findPlutoTransitSpan(
  natalLongitudes: Array<{ name: string; longitude: number }>,
  latitude: number,
  longitude: number,
  timezone: number,
  fromYear: number,
  toYear: number,
): { startYear: number; endYear: number; targets: string[] } | null {
  const hitYears = new Map<number, Set<string>>();

  for (let y = fromYear; y <= toYear; y++) {
    const transit = calculateChart(
      {
        year: y,
        month: 6,
        day: 15,
        hour: 12,
        minute: 0,
        second: 0,
        latitude,
        longitude,
        timezone,
      },
      { houseSystem: "placidus" },
    );
    const pluto = transit.planets.find((p) => p.name === "Pluto");
    if (!pluto) continue;

    for (const natal of natalLongitudes) {
      const dist = angularDistance(pluto.longitude, natal.longitude);
      if (aspectType(dist)) {
        if (!hitYears.has(y)) hitYears.set(y, new Set());
        hitYears.get(y)!.add(natal.name);
      }
    }
  }

  if (hitYears.size === 0) return null;

  const years = [...hitYears.keys()].sort((a, b) => a - b);
  let startYear = years[0]!;
  let endYear = years[0]!;
  const targets = new Set<string>();

  for (const y of years) {
    endYear = y;
    for (const t of hitYears.get(y)!) targets.add(t);
  }

  return { startYear, endYear, targets: [...targets] };
}

function clusterMilestoneAges(
  milestones: Milestone[],
  plutoStartAge: number | null,
  plutoEndAge: number | null,
): { ageStart: number; ageEnd: number; rationale: string[] } {
  const ages = milestones.map((m) => m.age);
  if (plutoStartAge !== null && plutoEndAge !== null) {
    ages.push(plutoStartAge, plutoEndAge);
  }

  if (ages.length === 0) {
    return {
      ageStart: 28,
      ageEnd: 38,
      rationale: ["无显著未来里程碑 — 使用默认成人整合窗口"],
    };
  }

  ages.sort((a, b) => a - b);

  let bestStart = ages[0]!;
  let bestEnd = ages[0]!;
  let bestWeight = 0;
  const windowSpan = 14;

  for (let i = 0; i < ages.length; i++) {
    const start = ages[i]!;
    const end = start + windowSpan;
    let weight = 0;
    const labels: string[] = [];

    for (const m of milestones) {
      if (m.age >= start && m.age <= end) {
        weight += m.weight;
        labels.push(m.label);
      }
    }

    if (
      plutoStartAge !== null &&
      plutoEndAge !== null &&
      plutoEndAge >= start &&
      plutoStartAge <= end
    ) {
      weight += 3;
    }

    if (weight > bestWeight) {
      bestWeight = weight;
      bestStart = start;
      bestEnd = Math.min(
        ages[ages.length - 1]! + 2,
        Math.max(...ages.filter((a) => a >= start && a <= end), start + 6),
      );
      if (plutoEndAge !== null) bestEnd = Math.max(bestEnd, plutoEndAge);
    }
  }

  const rationale = milestones
    .filter((m) => m.age >= bestStart && m.age <= bestEnd)
    .map((m) => m.label);

  return { ageStart: bestStart, ageEnd: bestEnd, rationale };
}

export function analyzeWesternPeak(
  input: BirthInput,
  now: Date = new Date(),
): SystemPeakWindow {
  const normalized = normalizeBirthInput(input);
  const [year, month, day] = normalized.birthDate.split("-").map(Number);
  const [hour, minute] = normalized.birthTime.split(":").map(Number);
  const timezone = getUtcOffsetHours(
    normalized.timezone,
    year,
    month,
    day,
    hour,
    minute,
  );

  const chart = calculateChart(
    {
      year,
      month,
      day,
      hour,
      minute,
      second: 0,
      latitude: normalized.latitude,
      longitude: normalized.longitude,
      timezone,
    },
    { houseSystem: "placidus" },
  );

  const birthYear = year;
  const currentAge = now.getFullYear() - birthYear;
  const currentYear = now.getFullYear();
  const rationale: string[] = [];

  const natalPersonal = chart.planets
    .filter((p) => PERSONAL_PLANETS.includes(p.name as (typeof PERSONAL_PLANETS)[number]))
    .map((p) => ({ name: p.name, longitude: p.longitude }));

  const plutoSpan = findPlutoTransitSpan(
    natalPersonal,
    normalized.latitude,
    normalized.longitude,
    getUtcOffsetHours(normalized.timezone, currentYear, 6, 15, 12, 0),
    currentYear,
    currentYear + 25,
  );

  let plutoStartAge: number | null = null;
  let plutoEndAge: number | null = null;
  if (plutoSpan) {
    plutoStartAge = plutoSpan.startYear - birthYear;
    plutoEndAge = plutoSpan.endYear - birthYear;
    rationale.push(
      `冥王星过境本命${plutoSpan.targets.join("、")}（${plutoSpan.startYear}–${plutoSpan.endYear}）— 深度转化与内在整合`,
    );
  }

  const milestones = buildLifeMilestones(currentAge);
  const { ageStart, ageEnd, rationale: milestoneLabels } = clusterMilestoneAges(
    milestones,
    plutoStartAge,
    plutoEndAge,
  );
  rationale.push(...milestoneLabels);

  const cusps = chart.houses.cusps.map((c) => ({ longitude: c.longitude }));
  const jupiter = chart.planets.find((p) => p.name === "Jupiter")!;
  const jupiterHouse = houseForLongitude(jupiter.longitude, cusps);
  if ([1, 5, 10].includes(jupiterHouse)) {
    rationale.push(`本命木星在第${jupiterHouse}宫 — 扩张型高峰宫位`);
  }

  const sun = chart.planets.find((p) => p.name === "Sun")!;
  const uranus = chart.planets.find((p) => p.name === "Uranus")!;
  const sunUranus = angularDistance(sun.longitude, uranus.longitude);
  if (sunUranus <= 10) {
    rationale.push(
      `太阳${sun.signName}与天王星${uranus.signName}合相（≈${sunUranus.toFixed(0)}°）— 突破常规的心理主题`,
    );
  }

  const goldenStart = ageStart + Math.max(1, Math.round((ageEnd - ageStart) * 0.15));
  const goldenEnd = Math.min(ageEnd, goldenStart + Math.min(8, Math.round((ageEnd - ageStart) * 0.45)));
  const peakAge = Math.round((goldenStart + goldenEnd) / 2);

  const theme =
    plutoSpan || sunUranus <= 10
      ? "心理整合与真实性觉醒"
      : jupiterHouse === 10
        ? "社会扩张与职业成熟"
        : "心理成熟度与宇宙时机的交点";

  return {
    system: "western",
    label: theme,
    ageStart,
    ageEnd,
    yearStart: birthYear + ageStart,
    yearEnd: birthYear + ageEnd,
    goldenAgeStart: goldenStart,
    goldenAgeEnd: goldenEnd,
    goldenYearStart: birthYear + goldenStart,
    goldenYearEnd: birthYear + goldenEnd,
    peakAge,
    peakYear: birthYear + peakAge,
    confidence: plutoSpan || milestoneLabels.length >= 2 ? "high" : "medium",
    rationale,
  };
}

export function formatWesternPeakForPrompt(window: SystemPeakWindow): string {
  return [
    `- 西方全盛主题：${window.label}`,
    `- 窗口：${window.ageStart}–${window.ageEnd}岁（${window.yearStart}–${window.yearEnd}）`,
    `- 心理高峰密集期：${window.goldenAgeStart}–${window.goldenAgeEnd}岁`,
    `- 信号：${window.rationale.join("；")}`,
  ].join("\n");
}
