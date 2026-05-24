import { calculateChart } from "celestine";
import type { BirthInput } from "../../types/birth-input.js";
import { normalizeBirthInput } from "../../bazi/resolve-birth-place.js";
import { getUtcOffsetHours } from "../../western/timezone-offset.js";
import type { VedicChartSnapshot } from "../../vedic/chart-builder.js";
import type { SystemPeakWindow } from "../types.js";

const DASHA_ORDER = [
  "Ketu",
  "Venus",
  "Sun",
  "Moon",
  "Mars",
  "Rahu",
  "Jupiter",
  "Saturn",
  "Mercury",
] as const;

const DASHA_YEARS: Record<(typeof DASHA_ORDER)[number], number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

const BENEFIC_LORDS = new Set(["Jupiter", "Venus", "Mercury"]);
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

function lahiriAyanamsa(y: number): number {
  return 23.85 + (y - 2000) * 0.013888;
}

function siderealLongitude(tropical: number, year: number): number {
  return ((tropical - lahiriAyanamsa(year)) % 360 + 360) % 360;
}

function nakshatraFromMoon(moonSid: number) {
  const span = 360 / 27;
  const index = Math.floor(moonSid / span);
  const within = moonSid - index * span;
  return {
    nakshatra: NAKSHATRAS[index] ?? NAKSHATRAS[0],
    fractionRemaining: 1 - within / span,
  };
}

interface DashaPeriod {
  lord: string;
  startYear: number;
  endYear: number;
}

function computeDashaTimeline(
  birthYear: number,
  startingLord: (typeof DASHA_ORDER)[number],
  balanceYears: number,
): DashaPeriod[] {
  const periods: DashaPeriod[] = [];
  let year = birthYear;
  let lordIndex = DASHA_ORDER.indexOf(startingLord);

  const firstEnd = year + Math.ceil(balanceYears);
  periods.push({ lord: startingLord, startYear: year, endYear: firstEnd });
  year = firstEnd;
  lordIndex = (lordIndex + 1) % DASHA_ORDER.length;

  for (let i = 0; i < 10; i++) {
    const lord = DASHA_ORDER[lordIndex]!;
    const endYear = year + DASHA_YEARS[lord];
    periods.push({ lord, startYear: year, endYear });
    year = endYear;
    lordIndex = (lordIndex + 1) % DASHA_ORDER.length;
  }
  return periods;
}

function scoreMahadasha(
  lord: string,
  lagnaLord: string,
  rahuHouse: number,
): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  if (BENEFIC_LORDS.has(lord)) {
    score += 3;
    reasons.push(`${lord}大运 — 吉星主运`);
  }
  if (lord === lagnaLord) {
    score += 3;
    reasons.push("Lagna主星大运 — 自我与整体人生高峰");
  }
  if (lord === "Rahu") {
    score += 2;
    reasons.push(`Rahu大运 — 突破传统；第${rahuHouse}宫主题激活`);
  }
  if (lord === "Saturn") {
    score += 1;
    reasons.push("Saturn大运 — 结构型高峰（58岁第二次回归为智慧型全盛）");
  }

  return { score, reasons };
}

function isKendraOrTrikona(house: number): boolean {
  return [1, 4, 5, 7, 9, 10].includes(house);
}

function antardashaPeakLord(mahaLord: string): string {
  const pairs: Record<string, string> = {
    Rahu: "Mercury",
    Venus: "Jupiter",
    Jupiter: "Venus",
    Mercury: "Rahu",
    Mars: "Jupiter",
    Moon: "Venus",
    Sun: "Mercury",
    Saturn: "Venus",
    Ketu: "Mercury",
  };
  return pairs[mahaLord] ?? "Jupiter";
}

function isSameDasha(
  a: { lord: string; startYear: number },
  b: { lord: string; startYear: number },
): boolean {
  return a.lord === b.lord && a.startYear === b.startYear;
}

export function analyzeVedicPeak(
  input: BirthInput,
  vedic: VedicChartSnapshot,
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
    { houseSystem: "whole-sign" },
  );

  const moon = chart.planets.find((p) => p.name === "Moon")!;
  const moonSid = siderealLongitude(moon.longitude, year);
  const ascSid = siderealLongitude(chart.angles.ascendant.longitude, year);
  const lagnaSign = SIGN_NAMES[Math.floor(ascSid / 30) % 12]!;
  const lagnaLord = SIGN_LORDS[lagnaSign];

  const { nakshatra, fractionRemaining } = nakshatraFromMoon(moonSid);
  const startingLord = nakshatra.lord as (typeof DASHA_ORDER)[number];
  const balanceYears = DASHA_YEARS[startingLord] * fractionRemaining;
  const timeline = computeDashaTimeline(year, startingLord, balanceYears);

  const scored = timeline.map((period) => ({
    period,
    ...scoreMahadasha(period.lord, lagnaLord, vedic.rahuHouse),
  }));

  const currentYear = now.getFullYear();
  const currentAge = currentYear - year;
  const lookaheadYears = 22;

  const withAdjustment = scored.map((s) => {
    const ageStart = s.period.startYear - year;
    const ageEnd = s.period.endYear - year;
    let adjusted = s.score;

    if (isSameDasha(s.period, vedic.currentMahadasha)) adjusted += 3;
    if (isSameDasha(s.period, vedic.nextMahadasha)) adjusted += 4;

    if (currentAge >= ageStart && currentAge < ageEnd) adjusted += 2;
    else if (ageStart > currentAge && ageStart <= currentAge + 8) adjusted += 2;

    if (s.period.lord === "Rahu" && isKendraOrTrikona(vedic.rahuHouse)) {
      adjusted += 1;
    }

    if (s.period.startYear > currentYear + lookaheadYears) adjusted -= 6;
    if (ageEnd < currentAge - 5) adjusted -= 8;

    return { ...s, adjusted, ageStart, ageEnd };
  });

  const pool = withAdjustment.filter(
    (s) =>
      s.period.endYear > currentYear &&
      s.period.startYear <= currentYear + lookaheadYears,
  );
  const candidates = pool.length > 0 ? pool : withAdjustment.filter(
    (s) => s.period.endYear > currentYear,
  );
  candidates.sort(
    (a, b) => b.adjusted - a.adjusted || a.period.startYear - b.period.startYear,
  );

  const best = candidates[0] ?? withAdjustment.sort((a, b) => b.adjusted - a.adjusted)[0]!;
  const maha = best.period;
  const antardashaLord = antardashaPeakLord(maha.lord);

  const ageStart = maha.startYear - year;
  const ageEnd = maha.endYear - year;
  const goldenStart = ageStart + 3;
  const goldenEnd = Math.min(ageEnd, goldenStart + 6);

  const peakYear = maha.startYear + Math.floor((maha.endYear - maha.startYear) * 0.4);
  const peakAge = peakYear - year;

  const rationale = [
    ...best.reasons,
    `${maha.lord} Mahadasha ${maha.startYear}–${maha.endYear}`,
    `高峰次运：${maha.lord}/${antardashaLord} Antardasha`,
    `Moon ${nakshatra.name}（${nakshatra.lord}）`,
    vedic.rahuKetuNote,
  ];

  return {
    system: "vedic",
    label: `${maha.lord} Mahadasha · ${antardashaLord} Antardasha 高峰`,
    ageStart,
    ageEnd,
    yearStart: maha.startYear,
    yearEnd: maha.endYear,
    goldenAgeStart: goldenStart,
    goldenAgeEnd: goldenEnd,
    goldenYearStart: year + goldenStart,
    goldenYearEnd: year + goldenEnd,
    peakAge,
    peakYear,
    confidence: best.score >= 4 ? "high" : "medium",
    rationale,
  };
}

export function formatVedicPeakForPrompt(window: SystemPeakWindow): string {
  return [
    `- 印度占星全盛：${window.label}`,
    `- Mahadasha 窗口：${window.ageStart}–${window.ageEnd}岁（${window.yearStart}–${window.yearEnd}）`,
    `- Antardasha 密集高峰：${window.goldenAgeStart}–${window.goldenAgeEnd}岁`,
    `- 精确高峰年：${window.peakYear}年（${window.peakAge}岁）`,
    `- 依据：${window.rationale.join("；")}`,
  ].join("\n");
}
