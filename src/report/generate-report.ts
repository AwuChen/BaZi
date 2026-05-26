import { buildFullSystemContent } from "../llm/assemble.js";
import { getProviderRegistry } from "../llm/providers/index.js";
import { buildUsageCost } from "../llm/usage-cost.js";
import type { BirthInput } from "../types/birth-input.js";
import type { SurveyInput } from "../types/survey-input.js";
import { defaultSurvey } from "../types/survey-input.js";
import {
  buildReportInputBundle,
  formatStructuredInput,
} from "./build-input-bundle.js";
import { loadReportPrompt } from "./load-prompt.js";
import { parseManifestReport, missingSections } from "./parse-report.js";
import type { GenerateReportOptions, GenerateReportResult } from "./types.js";
import type { ReportTypeId } from "./sections.js";

function buildUserMessage(bundle: ReturnType<typeof buildReportInputBundle>): string {
  return [
    "Generate the full v3.2 manifestation report (10 sections) for this person at their 全盛时期.",
    "",
    formatStructuredInput(bundle),
    "",
    "Follow the tri-system synthesis workflow in your instructions.",
    "Return markdown with exactly the ### section headers specified.",
  ].join("\n");
}

export async function generateManifestReport(
  birthInput: BirthInput,
  options: GenerateReportOptions = {},
): Promise<GenerateReportResult> {
  const reportType: ReportTypeId = options.reportType ?? "manifest";
  const survey = options.survey ?? defaultSurvey();
  const bundle = buildReportInputBundle(birthInput, survey);
  const { content: reportPrompt, file: promptFile } = loadReportPrompt(reportType);

  const system = buildFullSystemContent({
    systemPrompt: reportPrompt,
    chartContext: bundle.combinedSummary,
  });

  const registry = getProviderRegistry();
  const { provider, model } = registry.resolveDefaults(options.provider);
  const resolvedModel = options.model ?? model;
  const userMessage = buildUserMessage(bundle);

  const result = await registry.complete({
    provider,
    model: resolvedModel,
    maxTokens: 8192,
    chat: {
      system,
      messages: [{ role: "user", content: userMessage }],
    },
  });

  const sections = parseManifestReport(result.content);
  const missing = missingSections(sections);
  if (missing.length) {
    console.warn(
      `[report] Missing sections: ${missing.join(", ")} — prompt or model may need tuning`,
    );
  }

  const usage = buildUsageCost(result.provider, result.model, result.usage, {
    system,
    userMessage,
    outputText: result.content,
  });

  return {
    reportType,
    promptFile,
    sections,
    rawMarkdown: result.content,
    chartSummary: bundle.combinedSummary,
    meta: {
      currentAge: bundle.currentAge,
      birthLocal: `${birthInput.birthDate} ${birthInput.birthTime}`,
    },
    provider: result.provider,
    model: result.model,
    usage,
    promptChars: {
      system: system.length,
      user: userMessage.length,
    },
  };
}
