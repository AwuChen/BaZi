#!/usr/bin/env tsx
/**
 * Generate a manifestation report from birth input.
 *
 * npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male
 * npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male --out report.md
 */

import { writeFileSync } from "node:fs";
import { generateManifestReport } from "../src/report/generate-report.js";
import {
  loadGoldFixture,
  fixtureToBirthInput,
  fixtureToSurvey,
} from "../src/report/gold-fixture.js";
import { peakOverridesFromChartVerified } from "../src/report/peak-synthesis.js";
import { MANIFEST_REPORT_SECTIONS, MANIFEST_SECTION_TITLES } from "../src/report/sections.js";

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}

async function main(): Promise<void> {
  const fixtureId = arg("--fixture");
  let birthInput;
  let survey;
  let peakOverrides;
  let label = "";

  if (fixtureId) {
    const fixture = loadGoldFixture(fixtureId);
    birthInput = fixtureToBirthInput(fixture);
    survey = fixtureToSurvey(fixture);
    peakOverrides = peakOverridesFromChartVerified(fixture.chartVerified);
    label = `${fixture.id} — ${fixture.name}`;
  } else {
    const dob = arg("--dob");
    const time = arg("--time") ?? "12:00";
    const place = arg("--place");
    const gender = arg("--gender") as "male" | "female" | undefined;

    if (!dob || !place || !gender) {
      console.error(`Usage:
  npm run report -- --fixture ref-001
  npm run report -- --dob YYYY-MM-DD --time HH:MM --place City --gender male|female [--out file.md]

Prompt: src/report/prompts/manifest.md
Gold:   docs/gold-reports/fixtures/
`);
      process.exit(1);
    }

    birthInput = {
      birthDate: dob,
      birthTime: time,
      birthPlace: { nameEn: place, name: place },
      gender,
    };
  }

  console.log(`Generating v3.2 manifest report (tri-system)…`);
  if (label) console.log(`Fixture: ${label}`);
  console.log(`Prompt: src/report/prompts/manifest.md\n`);

  const result = await generateManifestReport(birthInput, { survey, peakOverrides });

  console.log(`Model: ${result.provider}/${result.model}`);
  console.log(`Age: ${result.meta.currentAge}\n`);
  console.log("═".repeat(60));

  for (const id of MANIFEST_REPORT_SECTIONS) {
    console.log(`\n## ${MANIFEST_SECTION_TITLES[id]}\n`);
    console.log(result.sections[id] || "(empty)");
  }

  const out = arg("--out");
  if (out) {
    writeFileSync(out, result.rawMarkdown, "utf8");
    console.log(`\n\nSaved raw markdown → ${out}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
