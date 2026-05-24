import { calculateChart } from "celestine";
import type { BirthInput } from "../types/birth-input.js";
import { normalizeBirthInput } from "../bazi/resolve-birth-place.js";
import { getUtcOffsetHours } from "../western/timezone-offset.js";

const NAKSHATRAS = [
  { name: "Ashwini", lord: "Ketu", chinese: " Ashwini（角宿）" },
  { name: "Bharani", lord: "Venus", chinese: "Bharani（亢宿）" },
  { name: "Krittika", lord: "Sun", chinese: "Krittika（娄宿）" },
  { name: "Rohini", lord: "Moon", chinese: "Rohini（昴宿）" },
  { name: "Mrigashira", lord: "Mars", chinese: "Mrigashira（觜宿）" },
  { name: "Ardra", lord: "Rahu", chinese: "Ardra（参宿）" },
  { name: "Punarvasu", lord: "Jupiter", chinese: "Punarvasu（井宿）" },
  { name: "Pushya", lord: "Saturn", chinese: "Pushya（鬼宿）" },
  { name: "Ashlesha", lord: "Mercury", chinese: "Ashlesha（柳宿）" },
  { name: "Magha", lord: "Ketu", chinese: "Magha（星宿）" },
  { name: "Purva Phalguni", lord: "Venus", chinese: "Purva Phalguni（张宿）" },
  { name: "Uttara Phalguni", lord: "Sun", chinese: "Uttara Phalguni（翼宿）" },
  { name: "Hasta", lord: "Moon", chinese: "Hasta（轸宿）" },
  { name: "Chitra", lord: "Mars", chinese: "Chitra（角宿）" },
  { name: "Swati", lord: "Rahu", chinese: "Swati（亢宿）" },
  { name: "Vishakha", lord: "Jupiter", chinese: "Vishakha（氐宿）" },
  { name: "Anuradha", lord: "Saturn", chinese: "Anuradha（房宿）" },
  { name: "Jyeshtha", lord: "Mercury", chinese: "Jyeshtha（心宿）" },
  { name: "Mula", lord: "Ketu", chinese: "Mula（尾宿）" },
  { name: "Purva Ashadha", lord: "Venus", chinese: "Purva Ashadha（箕宿）" },
  { name: "Uttara Ashadha", lord: "Sun", chinese: "Uttara Ashadha（斗宿）" },
  { name: "Shravana", lord: "Moon", chinese: "Shravana（女宿）" },
  { name: "Dhanishta", lord: "Mars", chinese: "Dhanishta（虚宿）" },
  { name: "Shatabhisha", lord: "Rahu", chinese: "Shatabhisha（危宿）" },
  { name: "Purva Bhadrapada", lord: "Jupiter", chinese: "Purva Bhadrapada（室宿）" },
  { name: "Uttara Bhadrapada", lord: "Saturn", chinese: "Uttara Bhadrapada（壁宿）" },
  { name: "Revati", lord: "Mercury", chinese: "Revati（奎宿）" },
] as const;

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

export interface DashaPeriod {
  lord: string;
  startYear: number;
  endYear: number;
  label: string;
}

export interface VedicChartSnapshot {
  moonNakshatra: string;
  currentMahadasha: DashaPeriod;
  nextMahadasha: DashaPeriod;
  rahuSign: string;
  rahuHouse: number;
  rahuKetuNote: string;
  d10CareerFocus: string;
  house7: string;
  chartSummary: string;
}

function lahiriAyanamsa(year: number): number {
  // Lahiri ayanamsa approximation (degrees)
  return 23.85 + (year - 2000) * 0.013888;
}

function siderealLongitude(tropicalLongitude: number, year: number): number {
  const sidereal = tropicalLongitude - lahiriAyanamsa(year);
  return ((sidereal % 360) + 360) % 360;
}

function nakshatraFromMoon(moonSiderealLongitude: number) {
  const span = 360 / 27;
  const index = Math.floor(moonSiderealLongitude / span);
  const within = moonSiderealLongitude - index * span;
  const fractionRemaining = 1 - within / span;
  const nakshatra = NAKSHATRAS[index] ?? NAKSHATRAS[0];
  return { nakshatra, fractionRemaining };
}

function computeDashaTimeline(
  birthYear: number,
  startingLord: (typeof DASHA_ORDER)[number],
  balanceYears: number,
): DashaPeriod[] {
  const periods: DashaPeriod[] = [];
  let year = birthYear;
  let lordIndex = DASHA_ORDER.indexOf(startingLord);

  let firstEnd = year + Math.ceil(balanceYears);
  periods.push({
    lord: startingLord,
    startYear: year,
    endYear: firstEnd,
    label: `${startingLord}大运，${year}—${firstEnd}`,
  });
  year = firstEnd;
  lordIndex = (lordIndex + 1) % DASHA_ORDER.length;

  for (let i = 0; i < 8; i++) {
    const lord = DASHA_ORDER[lordIndex]!;
    const duration = DASHA_YEARS[lord];
    const endYear = year + duration;
    periods.push({
      lord,
      startYear: year,
      endYear,
      label: `${lord}大运，${year}—${endYear}`,
    });
    year = endYear;
    lordIndex = (lordIndex + 1) % DASHA_ORDER.length;
  }

  return periods;
}

function findCurrentDasha(periods: DashaPeriod[], year: number): DashaPeriod {
  return (
    periods.find((period) => year >= period.startYear && year < period.endYear) ??
    periods[periods.length - 1]!
  );
}

function d10SignIndex(siderealLongitude: number): number {
  const signIndex = Math.floor(siderealLongitude / 30);
  const degreeInSign = siderealLongitude % 30;
  const part = Math.floor(degreeInSign / 3);
  const isOdd = signIndex % 2 === 0;
  if (isOdd) {
    return (signIndex + part) % 12;
  }
  return (signIndex + 8 + part) % 12;
}

function describeD10(sunSidereal: number, moonSidereal: number): string {
  const d10Sun = SIGN_NAMES[d10SignIndex(sunSidereal)]!;
  const d10Moon = SIGN_NAMES[d10SignIndex(moonSidereal)]!;
  return `D10太阳在${d10Sun}，D10月亮在${d10Moon} — 事业表达带有${d10Sun}的结构感与${d10Moon}的协作面`;
}

const HOUSE_THEMES: Record<number, string> = {
  1: "自我/身份",
  2: "资源/价值",
  3: "沟通/技能/学习",
  4: "家庭/根基",
  5: "创造/子女/喜悦",
  6: "日常/健康/服务",
  7: "关系/合作",
  8: "转化/共享资源",
  9: "哲学/远行/信念",
  10: "事业/社会角色",
  11: "社群/收益/愿景",
  12: "灵性/潜意识/退隐",
};

function describeHouse7(moonSidereal: number, ascSidereal: number): string {
  const ascSign = Math.floor(ascSidereal / 30);
  const house7Sign = (ascSign + 6) % 12;
  const signName = SIGN_NAMES[house7Sign]!;
  const lord = SIGN_LORDS[signName];
  return `第7宫头${signName}，主星${lord}；月亮在${SIGN_NAMES[Math.floor(moonSidereal / 30)]!}，关系需求重情感安全与节奏感`;
}

export function generateVedicChart(
  input: BirthInput,
  currentYear: number = new Date().getFullYear(),
): VedicChartSnapshot {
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

  const moon = chart.planets.find((planet) => planet.name === "Moon")!;
  const sun = chart.planets.find((planet) => planet.name === "Sun")!;
  const moonSidereal = siderealLongitude(moon.longitude, year);
  const sunSidereal = siderealLongitude(sun.longitude, year);
  const ascSidereal = siderealLongitude(chart.angles.ascendant.longitude, year);

  const { nakshatra, fractionRemaining } = nakshatraFromMoon(moonSidereal);
  const startingLord = nakshatra.lord as (typeof DASHA_ORDER)[number];
  const balanceYears = DASHA_YEARS[startingLord] * fractionRemaining;

  const dashaTimeline = computeDashaTimeline(year, startingLord, balanceYears);
  const currentMahadasha = findCurrentDasha(dashaTimeline, currentYear);
  const currentIndex = dashaTimeline.findIndex(
    (period) => period.lord === currentMahadasha.lord && period.startYear === currentMahadasha.startYear,
  );
  const nextMahadasha = dashaTimeline[currentIndex + 1] ?? dashaTimeline[1]!;

  const moonNakshatra = `${nakshatra.name}（${nakshatra.chinese.trim()}），月亮 sidereal ${moonSidereal.toFixed(1)}°`;
  const d10CareerFocus = describeD10(sunSidereal, moonSidereal);
  const house7 = describeHouse7(moonSidereal, ascSidereal);

  const rahu = chart.planets.find((planet) => planet.name === "Rahu");
  const ketu = chart.planets.find((planet) => planet.name === "Ketu");
  const rahuSidereal = rahu
    ? siderealLongitude(rahu.longitude, year)
    : moonSidereal;
  const rahuSignIndex = Math.floor(rahuSidereal / 30);
  const rahuSign = SIGN_NAMES[rahuSignIndex % 12]!;
  const ascSignIndex = Math.floor(ascSidereal / 30);
  const rahuHouse = ((rahuSignIndex - ascSignIndex + 12) % 12) + 1;
  const ketuSign = ketu
    ? SIGN_NAMES[Math.floor(siderealLongitude(ketu.longitude, year) / 30) % 12]!
    : "—";
  const rahuKetuNote = `Rahu在${rahuSign}（第${rahuHouse}宫，${HOUSE_THEMES[rahuHouse] ?? "人生主题"}）；Ketu在${ketuSign}（第${((rahuHouse + 6 - 1) % 12) + 1}宫）`;

  return {
    moonNakshatra,
    currentMahadasha,
    nextMahadasha,
    rahuSign,
    rahuHouse,
    rahuKetuNote,
    d10CareerFocus,
    house7,
    chartSummary: [
      "=== Vedic Chart (吠陀占星 · Lahiri) ===",
      `Moon Nakshatra: ${moonNakshatra}`,
      `Current Mahadasha: ${currentMahadasha.label}`,
      `Next Mahadasha: ${nextMahadasha.label}`,
      rahuKetuNote,
      `D10 focus: ${d10CareerFocus}`,
      `7th house: ${house7}`,
    ].join("\n"),
  };
}

export function formatVedicForPrompt(snapshot: VedicChartSnapshot): string {
  return [
    `- 月亮月宿（Nakshatra）：${snapshot.moonNakshatra}`,
    `- 当前大运（Mahadasha）：${snapshot.currentMahadasha.label}`,
    `- 下一大运：${snapshot.nextMahadasha.label}`,
    `- ${snapshot.rahuKetuNote}`,
    `- D10职业图重点：${snapshot.d10CareerFocus}`,
    `- 第7宫情况：${snapshot.house7}`,
  ].join("\n");
}
