#!/usr/bin/env tsx
/**
 * Generate a legacy manifestation report from birth input.
 *
 * npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male
 * npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male --out report.md
 */

import { writeFileSync } from "node:fs";
import { generateManifestReport } from "../src/report/generate-report.js";
import { MANIFEST_REPORT_SECTIONS, MANIFEST_SECTION_TITLES } from "../src/report/sections.js";

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}

async function main(): Promise<void> {
  const dob = arg("--dob");
  const time = arg("--time") ?? "12:00";
  const place = arg("--place");
  const gender = arg("--gender") as "male" | "female" | undefined;

  if (!dob || !place || !gender) {
    console.error(`Usage:
  npm run report -- --dob YYYY-MM-DD --time HH:MM --place City --gender male|female [--out file.md]

Prompt: src/report/prompts/manifest.md
`);
    process.exit(1);
  }

  const birthInput = {
    birthDate: dob,
    birthTime: time,
    birthPlace: { nameEn: place, name: place },
    gender,
  };

  console.log(`Generating v3.2 manifest report (tri-system)…`);
  console.log(`Prompt: src/report/prompts/manifest.md\n`);

  const result = await generateManifestReport(birthInput);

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
