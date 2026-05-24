#!/usr/bin/env tsx
/**
 * Generate a Manifestation Report (tri-system · 8 categories + peak intro).
 *
 * npm run manifestation -- --dob 1998-02-13 --time 16:25 --place Beijing --gender female
 * npm run manifestation -- --fixture ref-001
 * npm run manifestation -- --dob 1998-02-13 --time 16:25 --place Beijing --gender female --out report.md
 */

import { writeFileSync } from "node:fs";
import { generateManifestationReport } from "../src/manifestation/generate.js";
import {
  loadGoldFixture,
  fixtureToBirthInput,
  fixtureToSurvey,
} from "../src/report/gold-fixture.js";
import { peakOverridesFromChartVerified } from "../src/manifestation/types.js";
import {
  MANIFESTATION_SECTIONS,
  SECTION_TITLES,
} from "../src/manifestation/sections.js";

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
    // Gold overrides are for eval/fixture calibration only — never used in production API
    peakOverrides = peakOverridesFromChartVerified(fixture.chartVerified);
    label = `${fixture.id} — ${fixture.name}`;
  } else {
    const dob = arg("--dob");
    const time = arg("--time") ?? "12:00";
    const place = arg("--place");
    const gender = arg("--gender") as "male" | "female" | undefined;
    const name = arg("--name");

    if (!dob || !place || !gender) {
      console.error(`Usage:
  npm run manifestation -- --fixture ref-001
  npm run manifestation -- --dob YYYY-MM-DD --time HH:MM --place City --gender male|female [--name Name] [--out file.md]

Prompt: src/manifestation/prompts/system.md
`);
      process.exit(1);
    }

    birthInput = {
      birthDate: dob,
      birthTime: time,
      birthPlace: { nameEn: place, name: place },
      gender,
      name,
    };
  }

  console.log("Generating Manifestation Report (tri-system · 8 categories)…");
  if (label) console.log(`Fixture: ${label}`);
  console.log(`Prompt: src/manifestation/prompts/system.md\n`);

  const result = await generateManifestationReport(birthInput, {
    survey,
    peakOverrides,
  });

  console.log(`Model: ${result.provider}/${result.model}`);
  console.log(`Age: ${result.meta.currentAge}`);
  console.log(
    `Peak: ${result.peak.ageStart}–${result.peak.ageEnd} (${result.peak.yearStart}–${result.peak.yearEnd}) · ${result.peak.percentComplete}%`,
  );
  console.log("═".repeat(60));

  for (const id of MANIFESTATION_SECTIONS) {
    console.log(`\n## ${SECTION_TITLES[id]}\n`);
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
