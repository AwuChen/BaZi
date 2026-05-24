import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { generateManifestReport } from "../src/report/generate-report.js";
import {
  loadGoldFixture,
  fixtureToBirthInput,
  fixtureToSurvey,
  getPreferredGold,
  countFilledSections,
} from "../src/report/gold-fixture.js";
import {
  MANIFEST_REPORT_SECTIONS,
  MANIFEST_SECTION_TITLES,
  type ManifestSectionId,
} from "../src/report/sections.js";
import {
  peakOverridesFromChartVerified,
} from "../src/report/peak-synthesis.js";
import {
  suggestManifestPromptPatches,
  formatPromptSuggestionsMarkdown,
} from "../src/report/suggest-prompt.js";

const fixtureId = process.argv[2] ?? "ref-001";
const outFlag = process.argv.indexOf("--out");
const withSuggest = process.argv.includes("--suggest");
const outDir =
  outFlag !== -1 ? process.argv[outFlag + 1] : `eval-runs/${fixtureId}/latest`;

async function main(): Promise<void> {
  const fixture = loadGoldFixture(fixtureId);
  const birthInput = fixtureToBirthInput(fixture);
  const survey = fixtureToSurvey(fixture);
  const gold = getPreferredGold(fixture);
  const goldFilled = countFilledSections(gold.sections);

  console.log(`Fixture: ${fixture.id} — ${fixture.name}`);
  console.log(`Chart: ${fixture.chartVerified?.pillars ?? "see verify script"}`);
  console.log(`Gold: variation ${gold.variationId} (${goldFilled}/10 sections filled)\n`);

  console.log("Generating AI report (tri-system)…\n");
  const peakOverrides = peakOverridesFromChartVerified(fixture.chartVerified);
  const ai = await generateManifestReport(birthInput, { survey, peakOverrides });

  mkdirSync(outDir, { recursive: true });

  writeFileSync(join(outDir, "ai-report.md"), ai.rawMarkdown, "utf8");
  writeFileSync(join(outDir, "ai-sections.json"), JSON.stringify(ai.sections, null, 2));
  writeFileSync(join(outDir, "gold-sections.json"), JSON.stringify(gold.sections, null, 2));

  const comparison = MANIFEST_REPORT_SECTIONS.map((id) => ({
    id,
    title: MANIFEST_SECTION_TITLES[id],
    gold: gold.sections[id],
    ai: ai.sections[id],
    goldEmpty: !gold.sections[id].trim(),
    aiEmpty: !ai.sections[id].trim(),
  }));

  writeFileSync(join(outDir, "comparison.json"), JSON.stringify(comparison, null, 2));

  const md = [
    `# Compare · ${fixtureId}`,
    ``,
    `Prompt: \`src/report/prompts/manifest.md\``,
    `Model: ${ai.provider}/${ai.model}`,
    `Gold: variation ${gold.variationId} — ${gold.label}`,
    ``,
    `Edit prompt → re-run: \`npm run compare -- ${fixtureId}\``,
    ``,
    `---`,
    ``,
    ...comparison.flatMap((row) => [
      `## ${row.title}`,
      ``,
      `### Ta (gold)`,
      row.gold || "_(empty — Ta to fill)_",
      ``,
      `### AI`,
      row.ai || "_(empty)_",
      ``,
      `---`,
      ``,
    ]),
  ].join("\n");

  const comparePath = join(outDir, "compare.md");
  writeFileSync(comparePath, md, "utf8");

  if (withSuggest) {
    console.log("\nSuggesting manifest.md patches…\n");
    const suggestionResult = await suggestManifestPromptPatches({
      comparison: comparison.map((row) => ({
        id: row.id as ManifestSectionId,
        gold: row.gold,
        ai: row.ai,
      })),
      rejectExamples: fixture.rejectExamples,
      chartNotes: fixture.chartVerified,
    });

    const suggestPath = join(outDir, "prompt-suggestions.md");
    const suggestJsonPath = join(outDir, "prompt-suggestions.json");
    writeFileSync(
      suggestPath,
      formatPromptSuggestionsMarkdown(suggestionResult),
      "utf8",
    );
    writeFileSync(suggestJsonPath, JSON.stringify(suggestionResult, null, 2));

    console.log(
      `Prompt suggestions → ${suggestPath} (${suggestionResult.accepted.length} accepted, ${suggestionResult.rejected.length} rejected)`,
    );
    if (
      !suggestionResult.accepted.length &&
      !suggestionResult.rejected.length &&
      suggestionResult.diagnostics?.gapsAnalyzed.length
    ) {
      console.log(
        `  ↳ gaps found but no patches — see prompt-suggestions.md (LLM returned ${suggestionResult.diagnostics.rawSuggestionCount} raw)`,
      );
    }
  }

  console.log("═".repeat(60));
  for (const row of comparison) {
    const status =
      !row.gold.trim() ? "○ gold empty"
      : !row.ai.trim() ? "✗ ai empty"
      : "·";
    console.log(`${status} ${row.title}`);
  }

  console.log("\n" + "═".repeat(60));
  console.log(`\nSaved:`);
  console.log(`  ${comparePath}`);
  if (withSuggest) {
    console.log(`  ${join(outDir, "prompt-suggestions.md")}`);
  }
  console.log(`  ${join(outDir, "ai-report.md")}`);
  console.log(
    `\nNext: read compare.md${withSuggest ? " + prompt-suggestions.md" : ""} → edit src/report/prompts/manifest.md`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
