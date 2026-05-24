import { generateBaZiChart } from "../../bazi/chart-builder.js";
import { buildBaZiReportSnapshot } from "../../bazi/report-extras.js";
import { generateWesternChart } from "../../western/chart-builder.js";
import { generateVedicChart } from "../../vedic/chart-builder.js";
import type { BirthInput } from "../../types/birth-input.js";
import type { ManifestationCharts } from "../types.js";

export function compileManifestationCharts(
  input: BirthInput,
  now: Date = new Date(),
): ManifestationCharts {
  const bazi = generateBaZiChart(input);
  const western = generateWesternChart(input, now);
  const vedic = generateVedicChart(input, now.getFullYear());
  const baziSnapshot = buildBaZiReportSnapshot(bazi);

  return { bazi, baziSnapshot, western, vedic };
}
