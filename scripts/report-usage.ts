import { writeFileSync } from "node:fs";
import type { LLMUsageCost } from "../src/llm/usage-cost.js";
import { formatUsageCostDetail } from "../src/llm/usage-cost.js";

export function printReportUsage(usage: LLMUsageCost): void {
  console.log("\n── Usage & cost ──");
  for (const line of formatUsageCostDetail(usage)) {
    console.log(line);
  }
  console.log();
}

export function writeUsageSidecar(outPath: string, usage: LLMUsageCost): string {
  const sidecar = outPath.replace(/\.(md|markdown|txt)$/i, "") + ".usage.json";
  writeFileSync(
    sidecar,
    JSON.stringify(
      {
        ...usage,
        recordedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  );
  return sidecar;
}
