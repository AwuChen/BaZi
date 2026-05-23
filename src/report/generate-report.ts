import { generateBaZiChart } from "../bazi/chart-builder.js";
import { buildFullSystemContent } from "../llm/assemble.js";
import { getProviderRegistry } from "../llm/providers/index.js";
import type { BirthInput } from "../types/birth-input.js";
import { loadReportPrompt } from "./load-prompt.js";
import { parseManifestReport, missingSections } from "./parse-report.js";
import type { GenerateReportOptions, GenerateReportResult } from "./types.js";
import type { ReportTypeId } from "./sections.js";

function buildUserMessage(birthInput: BirthInput, currentAge: number): string {
  const place =
    birthInput.birthPlace?.nameEn ??
    birthInput.birthPlace?.name ??
    "unknown";
  return [
    "Generate the full manifestation report for this person.",
    "",
    `Birth date: ${birthInput.birthDate}`,
    `Birth time: ${birthInput.birthTime} (local)`,
    `Birthplace: ${place}`,
    `Gender: ${birthInput.gender}`,
    `Current age: ${currentAge}`,
    birthInput.name ? `Name: ${birthInput.name}` : "",
    "",
    "Use the BaZi chart appendix below your instructions.",
    "Return markdown with exactly the ### section headers specified.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateManifestReport(
  birthInput: BirthInput,
  options: GenerateReportOptions = {},
): Promise<GenerateReportResult> {
  const reportType: ReportTypeId = options.reportType ?? "manifest";
  const chart = generateBaZiChart(birthInput, { mode: "years_ahead", years: 0 });
  const { content: reportPrompt, file: promptFile } = loadReportPrompt(reportType);

  const system = buildFullSystemContent({
    systemPrompt: reportPrompt,
    chartContext: chart.chartSummary,
  });

  const registry = getProviderRegistry();
  const { provider, model } = registry.resolveDefaults(options.provider);

  const result = await registry.complete({
    provider,
    model: options.model ?? model,
    maxTokens: 4096,
    chat: {
      system,
      messages: [
        {
          role: "user",
          content: buildUserMessage(birthInput, chart.meta.currentAge),
        },
      ],
    },
  });

  const sections = parseManifestReport(result.content);
  const missing = missingSections(sections);
  if (missing.length) {
    console.warn(
      `[report] Missing sections: ${missing.join(", ")} — prompt or model may need tuning`,
    );
  }

  return {
    reportType,
    promptFile,
    sections,
    rawMarkdown: result.content,
    chartSummary: chart.chartSummary,
    meta: {
      currentAge: chart.meta.currentAge,
      birthLocal: chart.meta.birthLocal,
    },
    provider: result.provider,
    model: result.model,
    usage: result.usage,
  };
}
