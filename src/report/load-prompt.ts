import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { REPORT_TYPES, type ReportTypeId } from "./sections.js";

const PROMPTS_DIR = join(dirname(fileURLToPath(import.meta.url)), "prompts");

export function loadReportPrompt(reportType: ReportTypeId = "manifest"): {
  reportType: ReportTypeId;
  content: string;
  file: string;
} {
  const def = REPORT_TYPES[reportType];
  const file = join(PROMPTS_DIR, def.promptFile);
  if (!existsSync(file)) {
    throw new Error(`Report prompt not found: ${file}`);
  }
  return {
    reportType,
    content: readFileSync(file, "utf8"),
    file: def.promptFile,
  };
}

export function listReportPrompts(): Array<{
  id: ReportTypeId;
  label: string;
  file: string;
}> {
  return Object.values(REPORT_TYPES).map((t) => ({
    id: t.id,
    label: t.label,
    file: t.promptFile,
  }));
}
