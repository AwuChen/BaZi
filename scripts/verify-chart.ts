import { generateBaZiChart } from "../src/bazi/chart-builder.js";
import { computeFourPillarsForBirth, resolveBirthDateTime } from "../src/bazi/datetime.js";
import { normalizeBirthInput } from "../src/bazi/resolve-birth-place.js";
import { makeStemBranch } from "@4n6h4x0r/stem-branch";

const input = {
  birthDate: "1997-12-30",
  birthTime: "15:29",
  birthPlace: { nameEn: "Taipei" },
  gender: "male" as const,
};

const expected = {
  year: "丁丑",
  month: "壬子",
  day: "丙午",
  hour: "丙申",
  dayMaster: "丙",
  usefulElements: ["木", "火"],
};

const normalized = normalizeBirthInput(input);
const resolved = resolveBirthDateTime(normalized);
const pillars = computeFourPillarsForBirth(resolved.trueSolarDate);
const chart = generateBaZiChart(input);

const fmt = (p: { stem: string; branch: string }) => makeStemBranch(p.stem as never, p.branch as never);

const actual = {
  year: fmt(pillars.year),
  month: fmt(pillars.month),
  day: fmt(pillars.day),
  hour: fmt(pillars.hour),
};

console.log("=== Verification: 1997-12-30 15:29 Taipei Male ===\n");
console.log("Expected pillars:", expected.year, expected.month, expected.day, expected.hour);
console.log("Actual pillars:  ", actual.year, actual.month, actual.day, actual.hour);

const pillarMatch =
  actual.year === expected.year &&
  actual.month === expected.month &&
  actual.day === expected.day &&
  actual.hour === expected.hour;

console.log(pillarMatch ? "\n✓ Four Pillars MATCH" : "\n✗ Four Pillars MISMATCH");

console.log("\nDay master:", chart.dayMasterAnalysis.dayMaster, `(${chart.dayMasterAnalysis.strength})`);
console.log("Useful god:", chart.dayMasterAnalysis.usefulGod);
console.log("Taboo god:", chart.dayMasterAnalysis.tabooGod);
console.log(
  "Elements:",
  chart.elementBalance
    .map((e) => `${e.element} ${e.percentage}%`)
    .join(", "),
);
console.log("\nReference elements: 金38% 土33% 火18% 水11% 木0%");
console.log("Reference 喜用神: 木、火");

process.exit(pillarMatch ? 0 : 1);
