import type { ManifestSectionId, ManifestSections, ReportTypeId } from "./sections.js";

export interface GenerateReportOptions {
  reportType?: ReportTypeId;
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
