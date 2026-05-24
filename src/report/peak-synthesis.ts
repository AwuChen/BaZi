import type { ReportInputBundle } from "./format-input.js";

export interface PeakEraSynthesis {
  windowStartAge: number;
  windowEndAge: number;
  windowStartYear: number;
  windowEndYear: number;
  goldenStartAge: number;
  goldenEndAge: number;
  goldenStartYear: number;
  goldenEndYear: number;
  peakYear: number;
  peakAge: number;
  percentUnlocked: number;
  triSystemResonance: boolean;
  formattedBlock: string;
}

export interface PeakEraOverrides {
  windowStartAge?: number;
  windowEndAge?: number;
  goldenStartAge?: number;
  goldenEndAge?: number;
  peakYear?: number;
  peakAge?: number;
  percentUnlocked?: number;
}

function birthYearFromAge(currentAge: number, currentYear: number): number {
  return currentYear - currentAge;
}

function parsePeakYearNote(note: string): { peakYear?: number; peakAge?: number } {
  const yearMatch = note.match(/(\d{4})/);
  const ageMatch = note.match(/(\d{1,2})岁/);
  return {
    peakYear: yearMatch ? Number(yearMatch[1]) : undefined,
    peakAge: ageMatch ? Number(ageMatch[1]) : undefined,
  };
}

function parseAgeRange(note: string): { start?: number; end?: number } {
  const match = note.match(/(\d{1,2})\s*[–-]\s*(\d{1,2})/);
  if (!match) return {};
  return { start: Number(match[1]), end: Number(match[2]) };
}

export function peakOverridesFromChartVerified(
  chartVerified?: Record<string, string | number>,
): PeakEraOverrides | undefined {
  if (!chartVerified) return undefined;
  const overrides: PeakEraOverrides = {};

  const window = parseAgeRange(String(chartVerified.peakWindow ?? ""));
  if (window.start !== undefined) overrides.windowStartAge = window.start;
  if (window.end !== undefined) overrides.windowEndAge = window.end;

  const golden = parseAgeRange(String(chartVerified.goldenWindow ?? ""));
  if (golden.start !== undefined) overrides.goldenStartAge = golden.start;
  if (golden.end !== undefined) overrides.goldenEndAge = golden.end;

  const peak = parsePeakYearNote(String(chartVerified.peakYear ?? ""));
  if (peak.peakYear) overrides.peakYear = peak.peakYear;
  if (peak.peakAge) overrides.peakAge = peak.peakAge;

  const pct = String(chartVerified.percentUnlocked ?? "").match(/(\d{1,2})/);
  if (pct) overrides.percentUnlocked = Number(pct[1]);

  return Object.keys(overrides).length ? overrides : undefined;
}

function applyOverrides(
  base: Omit<PeakEraSynthesis, "formattedBlock">,
  overrides: PeakEraOverrides | undefined,
  birthYear: number,
): Omit<PeakEraSynthesis, "formattedBlock"> {
  if (!overrides) return base;
  const merged = { ...base, ...overrides };
  merged.windowStartYear = birthYear + merged.windowStartAge;
  merged.windowEndYear = birthYear + merged.windowEndAge;
  merged.goldenStartYear = birthYear + merged.goldenStartAge;
  merged.goldenEndYear = birthYear + merged.goldenEndAge;
  if (overrides.peakYear && !overrides.peakAge) {
    merged.peakAge = overrides.peakYear - birthYear;
  }
  if (overrides.peakAge && !overrides.peakYear) {
    merged.peakYear = birthYear + overrides.peakAge;
  }
  return merged;
}

/**
 * Tri-system peak synthesis (STEP 1–5 in code).
 * LLM must use PRECOMPUTED numbers for 全盛时期.
 */
export function computePeakEraSynthesis(
  bundle: ReportInputBundle,
  options: {
    currentYear?: number;
    overrides?: PeakEraOverrides;
  } = {},
): PeakEraSynthesis {
  const currentYear = options.currentYear ?? new Date().getFullYear();
  const birthYear = birthYearFromAge(bundle.currentAge, currentYear);
  const { bazi, vedic, western } = bundle;

  const peakDasha =
    vedic.nextMahadasha.lord === "Rahu" ||
    vedic.nextMahadasha.lord === "Jupiter" ||
    vedic.nextMahadasha.lord === "Venus"
      ? vedic.nextMahadasha
      : vedic.currentMahadasha;

  const dashaEndAge = peakDasha.endYear - birthYear;
  const baziEndAge = bundle.bazi.nextLuck?.endAge ?? bazi.peakLuck.endAge;

  const windowStartAge = bundle.currentAge;
  const windowEndAge = Math.min(baziEndAge, dashaEndAge, bundle.currentAge + 14);

  const goldenStartAge = windowStartAge + 2;
  const goldenEndAge = Math.min(windowStartAge + 8, windowEndAge - 2);

  let peakAge = Math.round((goldenStartAge + goldenEndAge) / 2);
  for (let age = goldenStartAge; age <= goldenEndAge; age++) {
    const year = birthYear + age;
    const branchIndex = ((year - 1996) % 12 + 12) % 12;
    if (branchIndex === 0) {
      peakAge = age;
      break;
    }
  }
  const peakYear = birthYear + peakAge;

  const foundationSpan = Math.max(
    vedic.currentMahadasha.endYear - vedic.currentMahadasha.startYear,
    1,
  );
  const yearsIntoFoundation =
    currentYear - vedic.currentMahadasha.startYear;
  const percentUnlocked = Math.min(
    Math.max(Math.round((yearsIntoFoundation / foundationSpan) * 22), 18),
    35,
  );

  const triSystemResonance =
    windowStartAge <= bundle.currentAge + 2 &&
    Boolean(western.plutoAquariusTransit);

  const base = applyOverrides(
    {
      windowStartAge,
      windowEndAge,
      windowStartYear: birthYear + windowStartAge,
      windowEndYear: birthYear + windowEndAge,
      goldenStartAge,
      goldenEndAge,
      goldenStartYear: birthYear + goldenStartAge,
      goldenEndYear: birthYear + goldenEndAge,
      peakYear,
      peakAge,
      percentUnlocked,
      triSystemResonance,
    },
    options.overrides,
    birthYear,
  );

  const formattedBlock = formatPeakBlock({
    ...base,
    bazi,
    vedic,
    western,
    peakDashaLabel: peakDasha.label,
    birthYear,
  });

  return { ...base, formattedBlock };
}

function formatPeakBlock(ctx: {
  windowStartAge: number;
  windowEndAge: number;
  windowStartYear: number;
  windowEndYear: number;
  goldenStartAge: number;
  goldenEndAge: number;
  goldenStartYear: number;
  goldenEndYear: number;
  peakYear: number;
  peakAge: number;
  percentUnlocked: number;
  triSystemResonance: boolean;
  bazi: ReportInputBundle["bazi"];
  vedic: ReportInputBundle["vedic"];
  western: ReportInputBundle["western"];
  peakDashaLabel: string;
  birthYear: number;
}): string {
  return [
    "## 全盛时期预分析（PRECOMPUTED — 全盛时期章节必须使用以下数字与结构）",
    "",
    `三系统共鸣：${ctx.triSystemResonance ? "是 — 三重指向同一窗口" : "部分 — 分开描述物质/心理峰"}`,
    "",
    "### 统一定位（STEP 4–5 输出）",
    `- 全盛时期：**${ctx.windowStartAge}–${ctx.windowEndAge}岁（${ctx.windowStartYear}–${ctx.windowEndYear}）**`,
    `- 黄金窗口：**${ctx.goldenStartAge}–${ctx.goldenEndAge}岁（${ctx.goldenStartYear}–${ctx.goldenEndYear}）**`,
    `- 最强单年：**${ctx.peakYear}年，${ctx.peakAge}岁**`,
    `- 目前已完成：**约 ${ctx.percentUnlocked}%**`,
    "",
    "### 八字角度（STEP 2）",
    `- 当前大运：${ctx.bazi.currentLuck.label}（${ctx.bazi.currentLuck.pillar.stemBranch}）`,
    `- 下一运：${ctx.bazi.nextLuck?.label ?? "—"}`,
    `- 大运全表见下 · 丙火官星/食伤创意见八字附录`,
    `- **勿**用「巅峰大运 ${ctx.bazi.peakAgeRange.start}–${ctx.bazi.peakAgeRange.end}岁（用神${ctx.bazi.usefulGod}）」覆盖以上统一定位`,
    "",
    "### 印度星盘角度（STEP 1）",
    `- 当前 Mahadasha：${ctx.vedic.currentMahadasha.label}`,
    `- 主峰 Mahadasha：${ctx.peakDashaLabel}`,
    `- ${ctx.vedic.rahuKetuNote}`,
    "",
    "### 西方星盘角度（STEP 3）",
    `- ${ctx.western.aquariusCluster}`,
    `- ${ctx.western.plutoAquariusTransit}`,
    "",
    "### 全盛时期章节必填结构",
    "1. 开头：三系统分别一段（**八字的角度 / 印度星盘的角度 / 西方星盘的角度**）",
    "2. 统一定位三行：全盛时期 / 黄金窗口 / 最强单年（**数字必须与上表一致**）",
    "3. 最强单年的状态描写（多维，不是只有钱）",
    "4. 目前已完成 % + 地基期说明",
    "5. 三件事缩短距离（编号 ①②③，行动层面）",
    "",
    "禁止：单独用「用神大运峰值」或「Mars大运=全盛」覆盖以上 PRECOMPUTED 数字。",
  ].join("\n");
}

export function formatPeakEraSynthesis(synthesis: PeakEraSynthesis): string {
  return synthesis.formattedBlock;
}
