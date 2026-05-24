import type { Element } from "@4n6h4x0r/stem-branch";
import { buildBaZiPeakSignals, formatBaZiPeakSignals } from "../../bazi/peak-signals.js";
import {
  buildBaZiPersonalitySignals,
  formatBaZiPersonalitySignals,
} from "../../bazi/personality-signals.js";
import { formatWesternForPrompt } from "../../western/chart-builder.js";
import {
  buildWesternPersonalitySignals,
  formatWesternPersonalitySignals,
} from "../../western/personality-signals.js";
import { formatVedicForPrompt } from "../../vedic/chart-builder.js";
import {
  buildVedicPersonalitySignals,
  formatVedicPersonalitySignals,
} from "../../vedic/personality-signals.js";
import type { BirthInput } from "../../types/birth-input.js";
import type { SurveyInput } from "../../types/survey-input.js";
import {
  CONFUSION_LABELS,
  DREAM_LOCATION_LABELS,
  PEAK_ARRIVAL_LABELS,
} from "../../types/survey-input.js";
import type { CategorySignals, ManifestationCharts, PeakEraSynthesis } from "../types.js";
import { formatBaZiPeakForPrompt } from "../peak/bazi.js";
import { formatWesternPeakForPrompt } from "../peak/western.js";
import { formatVedicPeakForPrompt } from "../peak/vedic.js";

const ELEMENT_DIRECTION: Record<Element, string> = {
  水: "北方/海边/国际港口城市",
  木: "东方/东南/文化艺术区",
  火: "南方/热闹商业区",
  金: "西方/西北/现代金融区",
  土: "中部/内陆/传统稳重城市",
};

const ELEMENT_COLORS: Record<Element, string> = {
  水: "蓝黑、流线型、近水",
  木: "绿色、原木、近公园绿地",
  火: "红橙、朝南、闹市中心",
  金: "白灰银、钢筋玻璃、商业金融区",
  土: "黄棕、砖石、低层或独栋",
};

function formatSurvey(survey: SurveyInput): string {
  return [
    `- 最大困惑：${CONFUSION_LABELS[survey.biggestConfusion]}`,
    `- 梦想生活场景：${DREAM_LOCATION_LABELS[survey.dreamLocation]}`,
    `- 被误解之处（用户自述）：${survey.misunderstoodAbout}`,
    `- 最害怕：${survey.biggestFear}`,
    `- 巅峰是否还在前方：${PEAK_ARRIVAL_LABELS[survey.peakStillAhead]}`,
  ].join("\n");
}

export function buildCategorySignals(
  input: BirthInput,
  charts: ManifestationCharts,
  peak: PeakEraSynthesis,
  survey: SurveyInput,
): CategorySignals {
  const { bazi, baziSnapshot, western, vedic } = charts;
  const useful = baziSnapshot.usefulGod;
  const dm = bazi.dayMasterAnalysis;

  const baziPersonality = buildBaZiPersonalitySignals(bazi);
  const westernPersonality = buildWesternPersonalitySignals(input);
  const vedicPersonality = buildVedicPersonalitySignals(input);
  const baziPeak = buildBaZiPeakSignals(bazi);

  const vedicWin = peak.systemWindows.find((w) => w.system === "vedic")!;
  const baziWin = peak.systemWindows.find((w) => w.system === "bazi")!;
  const westernWin = peak.systemWindows.find((w) => w.system === "western")!;

  const personality = [
    "## A. 性格与心态 — 三系统信号",
    formatBaZiPersonalitySignals(baziPersonality),
    formatWesternPersonalitySignals(westernPersonality),
    formatVedicPersonalitySignals(vedicPersonality),
    `- 核心矛盾素材：${baziPersonality.coreTensionHint}`,
    `- 校准模板建议：内外反差（上升 vs 日主/太阳）+ 被误解模板`,
  ].join("\n");

  const temperament = [
    "## B. 气质与样貌 — 三系统信号",
    `- 八字：日主${baziSnapshot.dayMaster} · ${dm.strength === "weak" ? "身弱→亲和柔软" : dm.strength === "strong" ? "身强→气场压人" : "中和"}`,
    `- 用神${useful} → 气色/方位：${ELEMENT_DIRECTION[useful]}`,
    `- 西方上升：${western.ascendant}（第一印象最直接）`,
    `- 金星/美感：见西方个人行星`,
    `- Vedic Lagna：${vedicPersonality.lagna}`,
    `- 月宿气质：${vedicPersonality.moonNakshatra}`,
    `- 输出要求：品牌/面料/配饰须与此人用神/金星/上升匹配（勿套用固定品牌或城市清单）`,
  ].join("\n");

  const homeCity = [
    "## C. 房屋与城市 — 三系统信号",
    `- 用神${useful} → 最佳方位：${ELEMENT_DIRECTION[useful]}`,
    `- 用神${useful} → 室内：${ELEMENT_COLORS[useful]}`,
    `- 八字财星柱位/驿马：${baziSnapshot.wealthPattern}`,
    `- 西方第4宫：${western.house4}`,
    `- MC/太阳线：${western.midheaven} · ${western.sun}`,
    `- Vedic 第4宫/移居：见 ${vedic.rahuKetuNote}`,
    `- 用户梦想场景：${DREAM_LOCATION_LABELS[survey.dreamLocation]}`,
    `- 输出要求：具体城市名、建筑类型、朝向、楼层、室内色调、窗外景色`,
  ].join("\n");

  const wealth = [
    "## D. 钱途与丰盛 — 三系统信号",
    `- 八字财富：${baziSnapshot.wealthPattern}`,
    `- 输出类型：${baziSnapshot.outputType}`,
    `- 喜${useful}气运时财源较活`,
    `- 西方第2/8/11宫：见 chart summary`,
    `- Vedic D10：${vedic.d10CareerFocus}`,
    `- 财富爆发窗口：${peak.goldenYearStart}–${peak.goldenYearEnd}，关键年 ${peak.peakYear}`,
    `- 输出要求：收入来源排序、天花板、关键时间节点、挑战与突破口`,
  ].join("\n");

  const career = [
    "## E. 天命事业 — 三系统信号",
    `- 八字格局/输出：${baziSnapshot.outputType} · 用神行业${useful}行`,
    `- 事业高峰大运：${baziWin.label}（${baziWin.yearStart}–${baziWin.yearEnd}）`,
    `- 西方 MC：${western.house10}`,
    `- 太阳宫位能量：${western.sun}`,
    `- Vedic：${vedic.d10CareerFocus} · ${vedic.rahuKetuNote}`,
    `- 全盛事业密集期：${peak.goldenYearStart}–${peak.goldenYearEnd}`,
    `- 输出要求：使命（动词非行业标签）、竞争优势、工作模式、具体工作场景画面`,
  ].join("\n");

  const partner = [
    "## F. 伴侣与家庭 — 三系统信号",
    `- 八字夫妻宫：${baziSnapshot.spousePalace}`,
    `- 子女缘：${baziSnapshot.childrenPalace}`,
    `- 西方第7宫：${western.house7}`,
    `- Vedic 第7宫：${vedic.house7}`,
    `- 婚姻窗口：Rahu/Jupiter 或 Venus 次运期（见 Vedic 大运表）`,
    `- 输出要求：伴侣性格/能量、相遇情境、关系动态、家庭画面（孩子/宠物/优先级）`,
  ].join("\n");

  const spirit = [
    "## G. 精神与享受 — 三系统信号",
    `- 八字食神/时柱：${baziPeak.creativeOutputNote}`,
    `- 偏印/独特精神兴趣：查十神结构 ${baziPersonality.tenGodSummary}`,
    `- 西方第5/9/12宫：见 chart summary`,
    `- Vedic 月宿享乐：${vedicPersonality.emotionalLayer}`,
    `- Atmakaraka：${vedicPersonality.atmakaraka}`,
    `- 输出要求：真正快乐的活动、精神滋养、闲暇人格、休闲时间与独处/社交比例`,
  ].join("\n");

  const misunderstood = [
    "## H. 被误读 — 三系统信号 + 用户自述",
    `- 用户自述：${survey.misunderstoodAbout}`,
    `- 八字弱点→超能力：七杀无制→破局魄力；伤官旺→突破规则表达；身弱→借力天才；正官旺→共情倾听`,
    `- 西方：土星/冥王星/海王星困难相位 → 纪律/转化/灵感`,
    `- Vedic：Rahu强→创新驱动；Ketu强→灵性智慧`,
    `- 校准模板：被误解模板（别人以为X，实际上是Y）× 3`,
    `- 输出要求：3个误读、命理原因、超能力、具体转化策略、当前挣扎如何打地基`,
  ].join("\n");

  const idealDay = [
    "## I. 日常一天 — 三系统信号",
    `- 设定年份：${peak.peakYear}（全盛期最强单年）`,
    `- 八字日主节奏：${baziSnapshot.dayMaster} · ${dm.strength}`,
    `- 用神能量时段：${useful}行`,
    `- 西方上升起床状态 + 第6宫日常：${western.ascendant} · ${western.house6}`,
    `- 月亮情感需求：${western.moon}`,
    `- Vedic 第3/6/12宫日常：Lagna ${vedicPersonality.lagna}`,
    `- 输出格式：时间线叙事（清晨→上午→中午→下午→傍晚→夜晚），不用段落`,
  ].join("\n");

  return {
    personality,
    temperament,
    homeCity,
    wealth,
    career,
    partner,
    spirit,
    misunderstood,
    idealDay,
  };
}

export function buildChartContext(
  input: BirthInput,
  charts: ManifestationCharts,
  peak: PeakEraSynthesis,
  survey: SurveyInput,
  signals: CategorySignals,
): string {
  const { bazi, western, vedic } = charts;
  const vedicWin = peak.systemWindows.find((w) => w.system === "vedic")!;
  const baziWin = peak.systemWindows.find((w) => w.system === "bazi")!;
  const westernWin = peak.systemWindows.find((w) => w.system === "western")!;

  return [
    "# 命盘输入",
    `- 出生：${bazi.meta.birthLocal} · ${bazi.meta.birthPlace} · ${bazi.meta.gender === "female" ? "女" : "男"}`,
    `- 当前年龄：${bazi.meta.currentAge}岁`,
    input.name ? `- 姓名：${input.name}` : "",
    "",
    "# 问卷",
    formatSurvey(survey),
    "",
    "# 全盛时期预计算（STEP 1–5 · 必须遵循）",
    peak.narrativeBrief,
    "",
    formatVedicPeakForPrompt(vedicWin),
    formatBaZiPeakForPrompt(baziWin),
    formatWesternPeakForPrompt(westernWin),
    "",
    "# 八字 Chart",
    bazi.chartSummary,
    formatBaZiPeakSignals(buildBaZiPeakSignals(bazi)),
    "",
    "# 西方 Chart",
    western.chartSummary,
    formatWesternForPrompt(western),
    "",
    "# 印度 Chart",
    vedic.chartSummary,
    formatVedicForPrompt(vedic),
    "",
    "# 分类信号（A–I）",
    signals.personality,
    signals.temperament,
    signals.homeCity,
    signals.wealth,
    signals.career,
    signals.partner,
    signals.spirit,
    signals.misunderstood,
    signals.idealDay,
  ]
    .filter(Boolean)
    .join("\n");
}
