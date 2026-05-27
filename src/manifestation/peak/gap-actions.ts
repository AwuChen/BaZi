import type { Element } from "@4n6h4x0r/stem-branch";
import type { BaZiChart } from "../../types/chart.js";
import type { SurveyInput } from "../../types/survey-input.js";
import {
  CONFUSION_LABELS,
  DREAM_LOCATION_LABELS,
  PEAK_ARRIVAL_LABELS,
} from "../../types/survey-input.js";
import type { BaZiReportSnapshot } from "../../bazi/report-extras.js";
import type { WesternChartSnapshot } from "../../western/chart-builder.js";
import type { VedicChartSnapshot } from "../../vedic/chart-builder.js";
import { buildBaZiPersonalitySignals } from "../../bazi/personality-signals.js";
import { buildWesternPersonalitySignals } from "../../western/personality-signals.js";
import { buildVedicPersonalitySignals } from "../../vedic/personality-signals.js";
import type { BirthInput } from "../../types/birth-input.js";
import type { PeakEraSynthesis } from "../types.js";

/** Plain-language weekly habits keyed by useful element (internal; LLM translates to prose). */
const ELEMENT_HABIT: Record<Element, string[]> = {
  木: [
    "每周 2 次、每次 45 分钟：写作/课程/播客等「向外表达」",
    "每月认识 1 位能给你反馈的人，而不是独自闷头",
  ],
  火: [
    "每月 1 次公开露面：演讲、直播、作品发布或带领小型项目",
    "把最耗能的「证明自己」场合砍掉一半，留给真正想做的展示",
  ],
  土: [
    "固定睡眠与进食时间 21 天不打乱，先稳住身体再谈野心",
    "整理一间专属工作角/书桌，作为每日开工仪式",
  ],
  金: [
    "只保留 1 个主项目，其他全部延后；每周五写 200 字进展复盘",
    "对无效会议/请求练习说「这周不行」，把专注力当货币",
  ],
  水: [
    "每周 1 次无屏幕散步或近水独处，用来清空头脑",
    "重大决定前睡一晚再答，用直觉核对而非立刻回复消息",
  ],
};

const DASHA_THEME: Record<string, string> = {
  Ketu: "减法与断舍离：退出一件不再服务的身份/项目",
  Venus: "美感与关系：改善一个空间或深化一段关键关系",
  Sun: "可见度：完成一件能代表你的公开作品",
  Moon: "情绪安全：建立可重复的安抚仪式（家、饮食、作息）",
  Mars: "行动：90 天内启动一个拖延已久的小战役（报名/签约/上线）",
  Rahu: "跨界：试一条非传统路径（新城市/新合作/新媒介）",
  Jupiter: "扩张：选课、考证或找导师，把视野拉高一级",
  Saturn: "结构：还一笔债/建一个预算/完成一个拖延的制度化流程",
  Mercury: "表达：连续 12 周每周输出 1 次（文章/视频/方案）",
};

const CONFUSION_STEPS: Record<
  SurveyInput["biggestConfusion"],
  (golden: string) => string[]
> = {
  direction: (golden) => [
    `列出 3 个你好奇的方向，在 ${golden} 之前每季度只试 1 个（小课/兼职/合作项目）`,
    "每个试点结束时写「继续/停止」两栏，用结果而不是焦虑做决定",
    "把「被误解」里隐藏的长处写进试点介绍，让别人看见真实优势",
  ],
  relationship: () => [
    "写下 3 条关系底线（时间、忠诚、成长空间），违反就暂停投入",
    "每月 1 次深度对话（非琐事），只谈「我们各自需要什么」",
    "停止向不对的人解释自己；把精力留给 1–2 个能接住你的人",
  ],
  money: (golden) => [
    `拆两列账本：生存现金流 vs 作品/资产；在 ${golden} 前让第二列有第一笔进账`,
    "选 1 个可验证的副业或作品，设定 90 天「最小可行收入」目标",
    "每两周复盘：钱是否来自你擅长的事，而不是仅来自忍耐",
  ],
  identity: () => [
    "用 3 个动词定义你（例如：连接/创造/守护），贴在可见处",
    "拒绝 1 个只为「像那么回事」的身份标签（头衔/圈子）",
    "每月做 1 件与动词一致、可拍照/可展示的小事作为自我证据",
  ],
};

interface ActionPlan {
  source: "八字" | "西方" | "问卷与时机";
  headlineHint: string;
  chartFact: string;
  steps: string[];
  thisWeek: string;
}

function currentLuckPillar(chart: BaZiChart): {
  label: string;
  favorable: boolean;
} | undefined {
  const period = chart.luckCycles.periods.find(
    (p) =>
      chart.meta.currentAge >= p.startAge &&
      chart.meta.currentAge <= p.endAge,
  );
  if (!period) return undefined;
  return {
    label: period.pillar.stemBranch,
    favorable: period.favorability === "favorable",
  };
}

function formatPlan(index: number, plan: ActionPlan): string {
  const n = ["①", "②", "③"][index]!;
  return [
    `${n} 来源：${plan.source}`,
    `标题（输出用·8字内动词·禁止术语）：${plan.headlineHint}`,
    `命盘依据（写进「为什么」时最多 1 句白话）：${plan.chartFact}`,
    "怎么做（输出时照抄为 1. 2. 3. 编号）：",
    ...plan.steps.map((s, i) => `  ${i + 1}. ${s}`),
    `本周可开始：${plan.thisWeek}`,
  ].join("\n");
}

function buildBaziPlan(
  chart: BaZiChart,
  snapshot: BaZiReportSnapshot,
  personality: ReturnType<typeof buildBaZiPersonalitySignals>,
): ActionPlan {
  const useful = snapshot.usefulGod;
  const luck = currentLuckPillar(chart);
  const habits = ELEMENT_HABIT[useful];

  let headline = "稳住节奏再发力";
  let chartFact = `你是${snapshot.dayMaster}日主，当前能量宜补${useful}行（见 appendix）`;
  let steps = [...habits];
  let thisWeek = habits[0]!;

  if (luck?.favorable) {
    headline = "选一件事做到可见";
    chartFact += `；现行走 ${luck.label}，适合把代表作推出去`;
    steps = [
      "选定 1 个能代表你的项目，写下 90 天发布日期",
      ...habits.slice(0, 2),
    ];
    thisWeek = "把项目拆成 3 个里程碑，写在日历上";
  } else if (luck) {
    headline = "先减损耗再谈突破";
    chartFact += `；现行走 ${luck.label}，宜收敛而非硬拼`;
    steps = [
      "列出最耗神的 2 件事，本周各砍掉或减半 1 件",
      "把省下的时间给 1 件能见底的小作品（可未完成，但要有进展）",
      habits[0]!,
    ];
    thisWeek = "完成「减法清单」并空出每周 3 小时给主作品";
  }

  if (personality.coreTensionHint.includes("官星") && personality.coreTensionHint.includes("食伤")) {
    steps.push(
      "每周 1 次「不为了证明」的创作：只为表达，不发给评判你的人",
    );
  }

  return { source: "八字", headlineHint: headline, chartFact, steps: steps.slice(0, 3), thisWeek };
}

function buildWesternPlan(
  input: BirthInput,
  western: WesternChartSnapshot,
  survey: SurveyInput,
  peak: GapActionsContext["peak"],
): ActionPlan {
  const westernP = buildWesternPersonalitySignals(input);
  const dream = DREAM_LOCATION_LABELS[survey.dreamLocation];

  const headline =
    peak.alignment === "split" ? "分清两种「成功」" : "把职业与日常对齐";

  const steps = [
    `对照 MC（${western.house10.cuspSign}）：写下 1 句「全盛期我在做什么工作」的画面`,
    `${westernP.outerInnerGap} → 每周留 1 晚给「内在那一面」，不要只活给外界看`,
    `把梦想场景「${dream}」落实成 1 个可去的地点/旅行或居住实验，写在 ${peak.goldenYearStart} 前的待办`,
  ];

  return {
    source: "西方",
    headlineHint: headline,
    chartFact: `${western.ascendant}上升 · ${western.sun} · ${western.moon}；${western.currentTransit.slice(0, 80)}`,
    steps,
    thisWeek: "用 15 分钟写下 MC 画面 + 选 1 个与梦想场景相关的小行动（订票/看房/约人）",
  };
}

function buildSurveyTimingPlan(
  survey: SurveyInput,
  vedic: VedicChartSnapshot,
  vedicP: ReturnType<typeof buildVedicPersonalitySignals>,
  peak: GapActionsContext["peak"],
): ActionPlan {
  const golden = `${peak.goldenYearStart}–${peak.goldenYearEnd}`;
  const fear =
    survey.biggestFear.length > 40
      ? `${survey.biggestFear.slice(0, 40)}…`
      : survey.biggestFear;
  const dashaTheme =
    DASHA_THEME[vedic.currentMahadasha.lord] ??
    "按当前人生季节做一件可验证的小步";

  const steps = [
    ...CONFUSION_STEPS[survey.biggestConfusion](golden).slice(0, 2),
    dashaTheme,
    `直面「${fear}」：写 3 条「如果我正在建设…」的句子，每周完成其中 1 条具体行动`,
  ];

  const peakNote =
    survey.peakStillAhead === "yes"
      ? `你相信巅峰在前方 — 现在约 ${peak.percentComplete}% 是铺路，把 ${golden} 标在日历上`
      : survey.peakStillAhead === "no"
        ? "你感到巅峰模糊 — 未来 90 天专注整合已有成果，不追逐新标签"
        : "你不确定 — 用 90 天实验代替空想，每月复盘一次";

  return {
    source: "问卷与时机",
    headlineHint: `对准你的${CONFUSION_LABELS[survey.biggestConfusion]}困惑`,
    chartFact: `${vedicP.moonNakshatra}；${vedic.currentMahadasha.startYear}–${vedic.currentMahadasha.endYear} ${vedic.currentMahadasha.lord} 主运；${peakNote}`,
    steps: steps.slice(0, 3),
    thisWeek: `写下你对「${survey.misunderstoodAbout.slice(0, 30)}…」的一句反击话术，并在 7 天内用 1 个行动证明它`,
  };
}

export interface GapActionsContext {
  input: BirthInput;
  chart: BaZiChart;
  snapshot: BaZiReportSnapshot;
  western: WesternChartSnapshot;
  vedic: VedicChartSnapshot;
  survey: SurveyInput;
  peak: Pick<
    PeakEraSynthesis,
    "goldenYearStart" | "goldenYearEnd" | "peakYear" | "percentComplete" | "alignment"
  >;
}

export function buildGapActions(ctx: GapActionsContext): string[] {
  const personality = buildBaZiPersonalitySignals(ctx.chart);
  const vedicP = buildVedicPersonalitySignals(ctx.input);

  const plans = [
    buildBaziPlan(ctx.chart, ctx.snapshot, personality),
    buildWesternPlan(ctx.input, ctx.western, ctx.survey, ctx.peak),
    buildSurveyTimingPlan(ctx.survey, ctx.vedic, vedicP, ctx.peak),
  ];

  return plans.map((p, i) => formatPlan(i, p));
}

/** Closing block the LLM must output after ①②③ */
export function buildGapActionClosingGuide(
  survey: SurveyInput,
  peak: Pick<
    PeakEraSynthesis,
    "goldenYearStart" | "goldenYearEnd" | "peakYear" | "percentComplete"
  >,
): string {
  const golden = `${peak.goldenYearStart}–${peak.goldenYearEnd}`;
  return [
    "【收束·90天行动纲领 — 必须在①②③之后单独输出】",
    "标题：**接下来 90 天，你可以这样走**",
    "结构：",
    "1. **一句话总目标**（对准全盛窗口，呼应读者最大困惑：" +
      CONFUSION_LABELS[survey.biggestConfusion] +
      "，禁止术语）",
    "2. **三个里程碑**（本月 / 第 2 个月 / 第 3 个月各 1 条，可勾选、可衡量）",
    `3. **一句收束鼓励**（连接 ${golden} 与最强年 ${peak.peakYear}，让读者感到「做得到」）`,
    "禁止：堆砌食神/用神/Mahadasha/大运/十神；禁止只有分析没有「本周/本月做什么」",
  ].join("\n");
}

export function buildGapActionWritingRules(): string {
  return [
    "═══ 序章·三件事 写作规则（消费者正文）═══",
    "- 每条结构：**小标题**（8字内动词）→ **为什么**（1–2句白话，命盘依据最多点 1 次）→ **怎么做**（编号 1. 2. 3.）→ **本周可开始**（1句）",
    "- 术语（用神、食伤、大运、Mahadasha、十神、官星等）**不得**出现在小标题与怎么做里；若必须提及，放在括号内且每条最多 1 次",
    "- 禁止空话（「保持积极」「相信自己」）；每条至少 1 个可执行动作 + 时间频率（每周/每月/90天）",
    "- 预计算素材须**翻译**成生活语言，不可照抄内部标签",
  ].join("\n");
}
