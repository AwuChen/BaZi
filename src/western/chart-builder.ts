import { calculateChart } from "celestine";
import type { BirthInput } from "../types/birth-input.js";
import { normalizeBirthInput } from "../bazi/resolve-birth-place.js";
import { getUtcOffsetHours } from "./timezone-offset.js";

const SIGN_NAMES = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

const SIGN_RULERS: Record<(typeof SIGN_NAMES)[number], string> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

export interface HouseRulerReading {
  house: number;
  cuspSign: string;
  ruler: string;
  rulerSign: string;
  rulerDegree: string;
  rulerHouse: number;
}

export interface WesternChartSnapshot {
  sun: string;
  moon: string;
  ascendant: string;
  midheaven: string;
  house7: HouseRulerReading;
  house10: HouseRulerReading;
  house4: HouseRulerReading;
  house6: HouseRulerReading;
  aquariusCluster: string;
  plutoAquariusTransit: string;
  currentTransit: string;
  chartSummary: string;
}

function signFromLongitude(longitude: number): (typeof SIGN_NAMES)[number] {
  const index = Math.floor(((longitude % 360) + 360) % 360 / 30) % 12;
  return SIGN_NAMES[index]!;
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

function describeHouseRuler(
  chart: ReturnType<typeof calculateChart>,
  houseNumber: number,
): HouseRulerReading {
  const cusp = chart.houses.cusps[houseNumber - 1]!;
  const cuspSign = cusp.signName as (typeof SIGN_NAMES)[number];
  const ruler = SIGN_RULERS[cuspSign];
  const rulerPlanet = chart.planets.find((planet) => planet.name === ruler)!;

  return {
    house: houseNumber,
    cuspSign,
    ruler,
    rulerSign: rulerPlanet.signName,
    rulerDegree: rulerPlanet.formatted,
    rulerHouse: rulerPlanet.house,
  };
}

function describeCurrentTransit(
  chart: ReturnType<typeof calculateChart>,
  timezoneIana: string,
  now: Date,
): string {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const day = now.getUTCDate();
  const offset = getUtcOffsetHours(timezoneIana, year, month, day, 12, 0);

  const transitChart = calculateChart(
    {
      year,
      month,
      day,
      hour: 12,
      minute: 0,
      second: 0,
      latitude: chart.input.latitude,
      longitude: chart.input.longitude,
      timezone: offset,
    },
    { houseSystem: chart.options.houseSystem },
  );

  const jupiter = transitChart.planets.find((planet) => planet.name === "Jupiter");
  if (!jupiter) return "木星行运信息暂不可用";

  const natalCusps = chart.houses.cusps.map((cusp) => ({ longitude: cusp.longitude }));
  const house = houseForLongitude(jupiter.longitude, natalCusps);
  const endYear = year + 1;

  return `木星过境第${house}宫，${year}—${endYear}（${jupiter.formatted}）`;
}

function describePlutoTransit(
  chart: ReturnType<typeof calculateChart>,
  timezoneIana: string,
  now: Date = new Date(),
): string {
  const natalTargets = chart.planets.filter((p) =>
    ["Sun", "Moon", "Mercury", "Venus", "Mars"].includes(p.name),
  );
  const startYear = now.getUTCFullYear();
  const endYear = startYear + 20;
  const hits: Array<{ year: number; planet: string }> = [];

  for (let y = startYear; y <= endYear; y++) {
    const offset = getUtcOffsetHours(timezoneIana, y, 6, 15, 12, 0);
    const transit = calculateChart(
      {
        year: y,
        month: 6,
        day: 15,
        hour: 12,
        minute: 0,
        second: 0,
        latitude: chart.input.latitude,
        longitude: chart.input.longitude,
        timezone: offset,
      },
      { houseSystem: chart.options.houseSystem },
    );
    const pluto = transit.planets.find((p) => p.name === "Pluto");
    if (!pluto) continue;

    for (const natal of natalTargets) {
      const diff = Math.abs(pluto.longitude - natal.longitude) % 360;
      const dist = diff > 180 ? 360 - diff : diff;
      if (dist <= 8 || Math.abs(dist - 180) <= 8) {
        hits.push({ year: y, planet: natal.name });
      }
    }
  }

  if (hits.length === 0) {
    const plutoNow = calculateChart(
      {
        year: startYear,
        month: 6,
        day: 15,
        hour: 12,
        minute: 0,
        second: 0,
        latitude: chart.input.latitude,
        longitude: chart.input.longitude,
        timezone: getUtcOffsetHours(timezoneIana, startYear, 6, 15, 12, 0),
      },
      { houseSystem: chart.options.houseSystem },
    ).planets.find((p) => p.name === "Pluto");
    return `冥王星当前在${plutoNow?.signName ?? "—"}；未来20年暂无合相/对分本命个人行星`;
  }

  const years = [...new Set(hits.map((h) => h.year))].sort((a, b) => a - b);
  const planets = [...new Set(hits.map((h) => h.planet))];
  return `冥王星将在${years[0]}–${years[years.length - 1]}年间合相/对分本命${planets.join("、")} — 深度转化主题（非外部幸运）`;
}

function describeSignCluster(
  chart: ReturnType<typeof calculateChart>,
): string {
  const groups = new Map<string, string[]>();
  for (const planet of chart.planets) {
    if (
      !["Sun", "Moon", "Mercury", "Venus", "Mars", "Uranus", "Neptune"].includes(
        planet.name,
      )
    ) {
      continue;
    }
    const list = groups.get(planet.signName) ?? [];
    list.push(`${planet.name}(${planet.formatted})`);
    groups.set(planet.signName, list);
  }

  const densest = [...groups.entries()]
    .filter(([, planets]) => planets.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)[0];

  return densest
    ? `${densest[0]}星群：${densest[1].join("、")}`
    : "无显著同星座星群（2+行星）";
}

function formatHouseRuler(reading: HouseRulerReading): string {
  return `第${reading.house}宫头${reading.cuspSign}，主星${reading.ruler}在${reading.rulerSign} ${reading.rulerDegree}（落第${reading.rulerHouse}宫）`;
}

export function generateWesternChart(
  input: BirthInput,
  now: Date = new Date(),
): WesternChartSnapshot {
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

  const sun = chart.planets.find((planet) => planet.name === "Sun")!;
  const moon = chart.planets.find((planet) => planet.name === "Moon")!;

  const house7 = describeHouseRuler(chart, 7);
  const house10 = describeHouseRuler(chart, 10);
  const house4 = describeHouseRuler(chart, 4);
  const house6 = describeHouseRuler(chart, 6);
  const signCluster = describeSignCluster(chart);
  const plutoTransit = describePlutoTransit(
    chart,
    normalized.timezone,
    now,
  );

  const snapshot: WesternChartSnapshot = {
    sun: sun.formatted,
    moon: moon.formatted,
    ascendant: chart.angles.ascendant.formatted,
    midheaven: chart.angles.midheaven.formatted,
    house7,
    house10,
    house4,
    house6,
    aquariusCluster: signCluster,
    plutoAquariusTransit: plutoTransit,
    currentTransit: describeCurrentTransit(chart, normalized.timezone, now),
    chartSummary: [
      "=== Western Natal Chart (西方占星) ===",
      `Sun: ${sun.formatted}`,
      `Moon: ${moon.formatted}`,
      `Ascendant: ${chart.angles.ascendant.formatted}`,
      `Midheaven (MC): ${chart.angles.midheaven.formatted}`,
      signCluster,
      plutoTransit,
      `House 7: ${formatHouseRuler(house7)}`,
      `House 10: ${formatHouseRuler(house10)}`,
      `House 4: ${formatHouseRuler(house4)}`,
      `House 6 (daily/body): ${formatHouseRuler(house6)}`,
      `Current transit: ${describeCurrentTransit(chart, normalized.timezone, now)}`,
    ].join("\n"),
  };

  return snapshot;
}

export function formatWesternForPrompt(snapshot: WesternChartSnapshot): string {
  return [
    `- 太阳星座/度数：${snapshot.sun}`,
    `- 月亮星座/度数：${snapshot.moon}`,
    `- 上升星座：${snapshot.ascendant}`,
    `- 天顶（MC）：${snapshot.midheaven}`,
    `- ${snapshot.aquariusCluster}`,
    `- ${snapshot.plutoAquariusTransit}`,
    `- 第7宫主星及位置：${formatHouseRuler(snapshot.house7)}`,
    `- 第10宫主星及位置：${formatHouseRuler(snapshot.house10)}`,
    `- 第4宫主星及位置：${formatHouseRuler(snapshot.house4)}`,
    `- 当前重要行运：${snapshot.currentTransit}`,
  ].join("\n");
}
