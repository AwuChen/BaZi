import type { SurveyInput } from "../types/survey-input.js";
import type { PeakEraOverrides } from "./peak-synthesis.js";
import type { ManifestSectionId, ManifestSections, ReportTypeId } from "./sections.js";

export interface GenerateReportOptions {
  reportType?: ReportTypeId;
  survey?: SurveyInput;
  peakOverrides?: PeakEraOverrides;
  provider?: "openai" | "anthropic";
  model?: string;
}

export interface GenerateReportResult {
  reportType: ReportTypeId;
  promptFile: string;
  sections: ManifestSections;
  rawMarkdown: string;
  chartSummary: string;
  meta: {
    currentAge: number;
    birthLocal: string;
  };
  provider: string;
  model: string;
  usage?: { inputTokens?: number; outputTokens?: number };
}

export interface ReportApiResponse {
  report: GenerateReportResult;
}
