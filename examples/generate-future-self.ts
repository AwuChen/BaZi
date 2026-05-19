import {
  buildFutureSelfBundle,
  generateBaZiChart,
  prepareFutureSelfChat,
  createChatSession,
  getPromptStats,
} from "../src/index.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUTPUT_DIR = join(import.meta.dirname, "output");

const sampleInput = {
  birthDate: "1990-05-15",
  birthTime: "14:30",
  timezone: "Asia/Taipei",
  longitude: 121.565,
  latitude: 25.033,
  gender: "male" as const,
  name: "Alex",
  hometown: { nameEn: "Taipei" },
};

const chart = generateBaZiChart(sampleInput, { mode: "years_ahead", years: 40 });
const bundle = buildFutureSelfBundle(chart);

console.log("=== BaZi Chart Summary ===\n");
console.log(chart.chartSummary);

console.log("\n=== Meta ===");
console.log(
  JSON.stringify(
    {
      currentAge: chart.meta.currentAge,
      targetAge: chart.meta.targetAge,
      targetYear: chart.meta.targetYear,
      trueSolarTime: chart.meta.trueSolarTime,
    },
    null,
    2,
  ),
);

console.log("\n=== Future Self Variants ===");
for (const variant of bundle.variants) {
  console.log(`- ${variant.id}: ${variant.label} (${variant.labelChinese})`);
}

const prompt = prepareFutureSelfChat(sampleInput, "aligned", {
  mode: "years_ahead",
  years: 40,
});

const stats = getPromptStats(prompt);
const session = createChatSession(prompt);

mkdirSync(OUTPUT_DIR, { recursive: true });

const fullPromptPath = join(OUTPUT_DIR, "full-system-prompt.txt");
writeFileSync(fullPromptPath, prompt.fullSystemContent, "utf8");

const openAIPath = join(OUTPUT_DIR, "openai-payload.json");
writeFileSync(
  openAIPath,
  JSON.stringify(session.toOpenAIPayload("gpt-4o"), null, 2),
  "utf8",
);

console.log("\n=== LLM Prompt (complete — not truncated) ===");
console.log(`Full system content: ${stats.fullSystemCharCount} chars (~${stats.estimatedTokens} tokens)`);
console.log(`  Persona section:   ${stats.personaCharCount} chars`);
console.log(`  Chart appendix:    ${stats.chartCharCount} chars`);
console.log(`Written to: ${fullPromptPath}`);
console.log(`OpenAI payload: ${openAIPath}`);

console.log("\n=== Session metadata ===");
console.log(JSON.stringify(session.getMetadata(), null, 2));
