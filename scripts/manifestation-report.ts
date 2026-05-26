#!/usr/bin/env tsx
/**
 * Generate a Manifestation Report (tri-system · 8 categories + peak intro).
 *
 * npm run manifestation -- --dob 1998-02-13 --time 16:25 --place Taipei --gender female
 * npm run manifestation -- --dob 1998-02-13 --time 16:25 --place Taipei --gender female --survey examples/survey.json --out report.md
 */

import { writeFileSync } from "node:fs";
import { generateManifestationReport } from "../src/manifestation/generate.js";
import {
  MANIFESTATION_SECTIONS,
  SECTION_TITLES,
} from "../src/manifestation/sections.js";
import { loadSurveyFromPath } from "./load-survey.js";
import { printReportUsage, writeUsageSidecar } from "./report-usage.js";

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}

async function main(): Promise<void> {
  const dob = arg("--dob");
  const time = arg("--time") ?? "12:00";
  const place = arg("--place");
  const gender = arg("--gender") as "male" | "female" | undefined;
  const name = arg("--name");
  const surveyPath = arg("--survey");

  if (!dob || !place || !gender) {
    console.error(`Usage:
  npm run manifestation -- --dob YYYY-MM-DD --time HH:MM --place City --gender male|female [--name Name] [--survey survey.json] [--out file.md]

Survey fields (survey.json):
  biggestConfusion: direction | relationship | money | identity
  dreamLocation: city | coast | mountains | unsure
  misunderstoodAbout: string (1-500 chars)
  biggestFear: string (1-500 chars)
  peakStillAhead: yes | unsure | no

Example: examples/survey.json

Prompt: src/manifestation/prompts/system.md
Refine: npm run prompt-coach -- --report report.md
`);
    process.exit(1);
  }

  const birthInput = {
    birthDate: dob,
    birthTime: time,
    birthPlace: { nameEn: place, name: place },
    gender,
    name,
  };

  const survey = surveyPath ? loadSurveyFromPath(surveyPath) : undefined;

  console.log("Generating Manifestation Report (tri-system · 8 categories)…");
  console.log(`Prompt: src/manifestation/prompts/system.md`);
  if (surveyPath) console.log(`Survey: ${surveyPath}`);
  console.log();

  const result = await generateManifestationReport(birthInput, { survey });

  console.log(`Model: ${result.provider}/${result.model}`);
  console.log(`Age: ${result.meta.currentAge}`);
  console.log(
    `Peak: ${result.peak.ageStart}–${result.peak.ageEnd} (${result.peak.yearStart}–${result.peak.yearEnd}) · ${result.peak.percentComplete}%`,
  );
  printReportUsage(result.usage);
  console.log("═".repeat(60));

  for (const id of MANIFESTATION_SECTIONS) {
    console.log(`\n## ${SECTION_TITLES[id]}\n`);
    console.log(result.sections[id] || "(empty)");
  }

  const out = arg("--out");
  if (out) {
    writeFileSync(out, result.rawMarkdown, "utf8");
    const usagePath = writeUsageSidecar(out, result.usage);
    console.log(`\n\nSaved raw markdown → ${out}`);
    console.log(`Saved usage/cost → ${usagePath}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
