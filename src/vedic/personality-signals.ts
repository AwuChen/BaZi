import { calculateChart } from "celestine";
import type { BirthInput } from "../types/birth-input.js";
import { normalizeBirthInput } from "../bazi/resolve-birth-place.js";
import { getUtcOffsetHours } from "../western/timezone-offset.js";

const NAKSHATRA_LORD_ZH: Record<string, string> = {
  Ketu: "计都",
  Venus: "金星",
  Sun: "太阳",
  Moon: "月亮",
  Mars: "火星",
  Rahu: "罗睺",
  Jupiter: "木星",
  Saturn: "土星",
  Mercury: "水星",
};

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

const SIGN_LORDS: Record<(typeof SIGN_NAMES)[number], string> = {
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

const NAKSHATRAS = [
  { name: "Ashwini", lord: "Ketu" },
  { name: "Bharani", lord: "Venus" },
  { name: "Krittika", lord: "Sun" },
  { name: "Rohini", lord: "Moon" },
  { name: "Mrigashira", lord: "Mars" },
  { name: "Ardra", lord: "Rahu" },
  { name: "Punarvasu", lord: "Jupiter" },
  { name: "Pushya", lord: "Saturn" },
  { name: "Ashlesha", lord: "Mercury" },
  { name: "Magha", lord: "Ketu" },
  { name: "Purva Phalguni", lord: "Venus" },
  { name: "Uttara Phalguni", lord: "Sun" },
  { name: "Hasta", lord: "Moon" },
  { name: "Chitra", lord: "Mars" },
  { name: "Swati", lord: "Rahu" },
  { name: "Vishakha", lord: "Jupiter" },
  { name: "Anuradha", lord: "Saturn" },
  { name: "Jyeshtha", lord: "Mercury" },
  { name: "Mula", lord: "Ketu" },
  { name: "Purva Ashadha", lord: "Venus" },
  { name: "Uttara Ashadha", lord: "Sun" },
  { name: "Shravana", lord: "Moon" },
  { name: "Dhanishta", lord: "Mars" },
  { name: "Shatabhisha", lord: "Rahu" },
  { name: "Purva Bhadrapada", lord: "Jupiter" },
  { name: "Uttara Bhadrapada", lord: "Saturn" },
  { name: "Revati", lord: "Mercury" },
] as const;

function lahiriAyanamsa(year: number): number {
  return 23.85 + (year - 2000) * 0.013888;
}

function siderealLongitude(tropicalLongitude: number, year: number): number {
  return ((tropicalLongitude - lahiriAyanamsa(year)) % 360 + 360) % 360;
}

function nakshatraFromMoon(moonSidereal: number) {
  const span = 360 / 27;
  const index = Math.floor(moonSidereal / span);
  return NAKSHATRAS[index] ?? NAKSHATRAS[0];
}

function atmakaraka(
  planets: Array<{ name: string; longitude: number }>,
  year: number,
): string {
  const classical = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
  let best = { name: "—", degInSign: -1 };
  for (const p of planets.filter((x) => classical.includes(x.name))) {
    const sid = siderealLongitude(p.longitude, year);
    const degInSign = sid % 30;
    if (degInSign > best.degInSign) best = { name: p.name, degInSign };
  }
  return best.name;
}

export interface VedicPersonalitySignals {
  lagna: string;
  lagnaLord: string;
  moonNakshatra: string;
  chandraLagna: string;
  atmakaraka: string;
  rahuKetu: string;
  emotionalLayer: string;
}

export function buildVedicPersonalitySignals(
  input: BirthInput,
): VedicPersonalitySignals {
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
    { houseSystem: "whole-sign" },
  );

  const moon = chart.planets.find((p) => p.name === "Moon")!;
  const asc = chart.angles.ascendant;
  const moonSid = siderealLongitude(moon.longitude, year);
  const ascSid = siderealLongitude(asc.longitude, year);
  const lagnaSign = SIGN_NAMES[Math.floor(ascSid / 30) % 12]!;
  const lagnaLord = SIGN_LORDS[lagnaSign];
  const moonSign = SIGN_NAMES[Math.floor(moonSid / 30) % 12]!;
  const nak = nakshatraFromMoon(moonSid);
  const ak = atmakaraka(chart.planets, year);

  const rahu = chart.planets.find((p) => p.name === "Rahu");
  const ketu = chart.planets.find((p) => p.name === "Ketu");
  const rahuSign = rahu
    ? SIGN_NAMES[Math.floor(siderealLongitude(rahu.longitude, year) / 30) % 12]!
    : null;
  const ketuSign = ketu
    ? SIGN_NAMES[Math.floor(siderealLongitude(ketu.longitude, year) / 30) % 12]!
    : null;

  const lordZh = NAKSHATRA_LORD_ZH[nak.lord] ?? nak.lord;
  const emotionalLayer =
    nak.lord === "Venus"
      ? `${nak.name}（${lordZh}星宿）— 美、享乐、创造、感官滋养；环境粗糙时能量下降`
      : `${nak.name}（${lordZh}星宿）— 最精细的情感层`;

  return {
    lagna: `Lagna（上升）${lagnaSign} sidereal`,
    lagnaLord: `Lagna主 ${lagnaLord}`,
    moonNakshatra: `Moon ${nak.name} · ${emotionalLayer}`,
    chandraLagna: `Chandra Lagna（月亮星座）${moonSign} — 情感安全感底层`,
    atmakaraka: `Atmakaraka ${ak} — 灵魂核心课题与驱动`,
    rahuKetu:
      rahuSign && ketuSign
        ? `Rahu ${rahuSign} / Ketu ${ketuSign}`
        : "Rahu/Ketu — see 吠陀 chart summary",
    emotionalLayer,
  };
}

export function formatVedicPersonalitySignals(signals: VedicPersonalitySignals): string {
  return [
    `- ${signals.lagna}`,
    `- ${signals.lagnaLord}`,
    `- ${signals.moonNakshatra}`,
    `- ${signals.chandraLagna}`,
    `- ${signals.atmakaraka}`,
    `- ${signals.rahuKetu}`,
  ].join("\n");
}
