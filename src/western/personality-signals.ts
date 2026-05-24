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

const SIGN_ELEMENT: Record<(typeof SIGN_NAMES)[number], string> = {
  Aries: "火",
  Taurus: "土",
  Gemini: "风",
  Cancer: "水",
  Leo: "火",
  Virgo: "土",
  Libra: "风",
  Scorpio: "水",
  Sagittarius: "火",
  Capricorn: "土",
  Aquarius: "风",
  Pisces: "水",
};

const SIGN_MODALITY: Record<(typeof SIGN_NAMES)[number], string> = {
  Aries: "基本",
  Taurus: "固定",
  Gemini: "变动",
  Cancer: "基本",
  Leo: "固定",
  Virgo: "变动",
  Libra: "基本",
  Scorpio: "固定",
  Sagittarius: "变动",
  Capricorn: "基本",
  Aquarius: "固定",
  Pisces: "变动",
};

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

export interface WesternPersonalitySignals {
  personalPlanets: string;
  sunUranusNote: string;
  sunMoonAspect: string;
  elementRatio: string;
  modalityRatio: string;
  chartRuler: string;
  outerInnerGap: string;
}

function angularDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function describeAspect(deg: number): string {
  const aspects: Array<[number, string]> = [
    [0, "合相"],
    [60, "六分相"],
    [90, "四分相"],
    [120, "三分相"],
    [180, "对分相"],
  ];
  for (const [target, name] of aspects) {
    if (Math.abs(deg - target) <= 8) return name;
  }
  return `${deg.toFixed(0)}°（非主要相位）`;
}

function ratioLine(
  counts: Record<string, number>,
  labels: Record<string, string>,
): string {
  return Object.entries(counts)
    .map(([k, v]) => `${labels[k] ?? k}${v}`)
    .join(" / ");
}

export function buildWesternPersonalitySignals(
  input: BirthInput,
): WesternPersonalitySignals {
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

  const names = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus"] as const;
  const planets = names.map((name) => chart.planets.find((p) => p.name === name)!);

  const personalPlanets = planets
    .slice(0, 6)
    .map((p) => `${p.name} ${p.signName} ${p.formatted}`)
    .join(" · ");

  const sun = planets[0]!;
  const moon = planets[1]!;
  const uranus = planets[7]!;
  const ascSign = chart.angles.ascendant.signName as (typeof SIGN_NAMES)[number];

  const sunUranusDeg = angularDistance(sun.longitude, uranus.longitude);
  const sunUranusNote =
    sunUranusDeg <= 10
      ? `太阳${sun.formatted}合天王星${uranus.formatted}（≈${sunUranusDeg.toFixed(0)}°）— 独立/突破常规的内核配置`
      : `太阳 ${sun.formatted}；天王星 ${uranus.formatted}（相距${sunUranusDeg.toFixed(0)}°）`;

  const sunMoonDeg = angularDistance(sun.longitude, moon.longitude);
  const sunMoonAspect = `太阳-月亮 ${describeAspect(sunMoonDeg)}（${sun.signName} vs ${moon.signName}）— 核心矛盾 primary source`;

  const elementCounts = { 火: 0, 土: 0, 风: 0, 水: 0 };
  const modalityCounts = { 基本: 0, 固定: 0, 变动: 0 };
  for (const p of planets.slice(0, 7)) {
    const sign = p.signName as (typeof SIGN_NAMES)[number];
    elementCounts[SIGN_ELEMENT[sign] as keyof typeof elementCounts]++;
    modalityCounts[SIGN_MODALITY[sign] as keyof typeof modalityCounts]++;
  }

  const ruler = SIGN_RULERS[ascSign];
  const rulerPlanet = chart.planets.find((p) => p.name === ruler)!;

  const outerInnerGap = `上升 ${ascSign}（外在第一印象）vs 太阳 ${sun.signName} + 月亮 ${moon.signName}（内核）— 若不一致，差距即矛盾素材`;

  return {
    personalPlanets,
    sunUranusNote,
    sunMoonAspect,
    elementRatio: ratioLine(elementCounts, { 火: "火", 土: "土", 风: "风", 水: "水" }),
    modalityRatio: ratioLine(modalityCounts, { 基本: "基本", 固定: "固定", 变动: "变动" }),
    chartRuler: `命主星 ${ruler} 在 ${rulerPlanet.signName} ${rulerPlanet.formatted}（落第${rulerPlanet.house}宫）`,
    outerInnerGap,
  };
}

export function formatWesternPersonalitySignals(signals: WesternPersonalitySignals): string {
  return [
    `- 个人行星：${signals.personalPlanets}`,
    `- ${signals.sunUranusNote}`,
    `- ${signals.sunMoonAspect}`,
    `- 元素比例：${signals.elementRatio}`,
    `- 模式比例：${signals.modalityRatio}`,
    `- ${signals.chartRuler}`,
    `- ${signals.outerInnerGap}`,
  ].join("\n");
}
