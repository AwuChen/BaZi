import { generateBaZiChart } from "../src/bazi/chart-builder.js";

const c = generateBaZiChart(
  {
    birthDate: "1997-12-30",
    birthTime: "15:29",
    birthPlace: { nameEn: "Taipei" },
    gender: "male",
  },
  { mode: "years_ahead", years: 0 },
);

console.log(JSON.stringify({
  age: c.meta.currentAge,
  pillars: `${c.pillarReadings.map((p) => p.stemBranch).join(" ")}`,
  useful: c.dayMasterAnalysis.usefulGod,
  taboo: c.dayMasterAnalysis.tabooGod,
  location: c.locationAnalysis.primaryCity.nameEn,
  verdict: c.locationAnalysis.verdictSummary,
  periods: c.luckCycles.periods.map((p) => ({
    ages: `${p.startAge}-${p.endAge}`,
    pillar: `${p.pillar.stem}${p.pillar.branch}`,
    favorability: p.favorability,
  })),
}, null, 2));
