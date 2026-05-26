import { buildFullSystemContent } from "../llm/assemble.js";
import { getProviderRegistry } from "../llm/providers/index.js";
import { buildUsageCost } from "../llm/usage-cost.js";
import type { LLMUsageCost } from "../llm/usage-cost.js";
import type { BirthInput } from "../types/birth-input.js";
import { buildManifestationBundle } from "./bundle.js";
import {
  loadManifestationPrompt,
  parseManifestationReport,
  sectionsToMarkdown,
} from "./parse.js";
import type {
  GenerateManifestationOptions,
  GenerateManifestationResult,
} from "./types.js";

function buildUserMessage(
  bundle: ReturnType<typeof buildManifestationBundle>,
): string {
  const dm = bundle.charts.baziSnapshot;
  return [
    "请根据系统提示中的三系统命盘与预计算全盛时期数据，生成完整的 Manifestation Report（10节）。",
    "",
    `出生：${bundle.charts.bazi.meta.birthLocal} · ${bundle.charts.bazi.meta.birthPlace}`,
    `当前年龄：${bundle.meta.currentAge}岁`,
    `八字：${dm.dayMaster} · 用神${dm.usefulGod} · ${bundle.charts.bazi.dayMasterAnalysis.strength === "weak" ? "身弱" : bundle.charts.bazi.dayMasterAnalysis.strength === "strong" ? "身强" : "中和"}`,
    `全盛窗口（预计算）：${bundle.peak.ageStart}–${bundle.peak.ageEnd}岁（${bundle.peak.yearStart}–${bundle.peak.yearEnd}）`,
    `黄金窗口：${bundle.peak.goldenAgeStart}–${bundle.peak.goldenAgeEnd}岁 · 最强年 ${bundle.peak.peakYear}`,
    `进度：约 ${bundle.peak.percentComplete}%`,
    "",
    "严格使用 ### 标题格式，按序输出全部章节。",
  ].join("\n");
}

export async function generateManifestationReport(
  birthInput: BirthInput,
  options: GenerateManifestationOptions = {},
): Promise<GenerateManifestationResult> {
  const bundle = buildManifestationBundle(birthInput, options);
  const systemPrompt = loadManifestationPrompt();
  const system = buildFullSystemContent({
    systemPrompt,
    chartContext: bundle.chartContext,
  });

  const registry = getProviderRegistry();
  const { provider, model } = registry.resolveDefaults(options.provider);
  const resolvedModel = options.model ?? model;
  const userMessage = buildUserMessage(bundle);

  const result = await registry.complete({
    provider,
    model: resolvedModel,
    maxTokens: 16384,
    chat: {
      system,
      messages: [{ role: "user", content: userMessage }],
    },
  });

  const sections = parseManifestationReport(result.content);
  const rawMarkdown = sectionsToMarkdown(sections);
  const usage: LLMUsageCost = buildUsageCost(
    result.provider,
    result.model,
    result.usage,
    { system, userMessage, outputText: result.content },
  );

  return {
    sections,
    rawMarkdown,
    peak: bundle.peak,
    provider: result.provider,
    model: result.model,
    meta: bundle.meta,
    usage,
    promptChars: {
      system: system.length,
      user: userMessage.length,
    },
  };
}
