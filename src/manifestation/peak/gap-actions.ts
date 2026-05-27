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

const USEFUL_GOD_ACTION: Record<Element, string> = {
  木: "每周留出固定时段做「表达/创作/学习」输出，让木气流通",
  火: "主动争取可见度与舞台（演讲、发布、领导小项目），让火气升旺",
  土: "建立可重复的日常节奏与身体根基（睡眠、饮食、空间），让土气稳固",
  金: "用标准与边界保护专注力，把精力集中在一件可衡量的精品上",
  水: "留出独处与输入时间（阅读、散步、近水），让水气滋养直觉",
};

const CONFUSION_ACTION: Record<
  SurveyInput["biggestConfusion"],
  (useful: Element) => string
> = {
  direction: (u) =>
    `针对「方向」困惑：以用神${u}为罗盘，每季度做一次小实验（新技能/新城市/新合作），用结果校准而非空想`,
  relationship: () =>
    `针对「关系」困惑：先厘清你在关系里的非谈判底线（见夫妻宫/第7宫主题），再决定是否投入`,
  money: () =>
    `针对「钱」困惑：把收入目标拆成「现金流 + 作品资产」两轨，在黄金窗口 ${"{{golden}}"} 前建立可验证的副业/作品`,
  identity: () =>
    `针对「身份认同」困惑：用「动词」定义自己正在成为谁（创造/连接/守护），少贴行业标签`,
};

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

function currentLuckPillar(chart: BaZiChart): string | undefined {
  const period = chart.luckCycles.periods.find(
    (p) =>
      chart.meta.currentAge >= p.startAge &&
      chart.meta.currentAge <= p.endAge,
  );
  return period
    ? `${period.pillar.stemBranch}大运（${period.favorability === "favorable" ? "喜" : period.favorability === "unfavorable" ? "忌" : "平"}）`
    : undefined;
}

/** Three personalized seeds: one BaZi, one Western, one Vedic, each informed by survey where relevant. */
export function buildGapActions(ctx: GapActionsContext): string[] {
  const { chart, snapshot, western, vedic, survey, peak, input } = ctx;
  const personality = buildBaZiPersonalitySignals(chart);
  const westernP = buildWesternPersonalitySignals(input);
  const vedicP = buildVedicPersonalitySignals(input);
  const useful = snapshot.usefulGod;
  const luck = currentLuckPillar(chart);
  const golden = `${peak.goldenYearStart}–${peak.goldenYearEnd}`;

  const fearSnippet =
    survey.biggestFear.length > 48
      ? `${survey.biggestFear.slice(0, 48)}…`
      : survey.biggestFear;

  const baziAction = [
    `【八字·${snapshot.dayMaster}·用神${useful}】${personality.coreTensionHint}`,
    USEFUL_GOD_ACTION[useful],
    luck ? `当前${luck}：${luck.includes("忌") ? "先减损耗、打地基，不在错误战场硬证明" : "可加大投入，把窗口用在刀刃上"}` : "",
    `结构提示：${personality.officerNote}`,
  ]
    .filter(Boolean)
    .join("；");

  const westernAction = [
    `【西方·${western.ascendant}升·${western.sun}·${western.moon}】`,
    `MC/第10宫：${western.house10.cuspSign} → ${western.house10.ruler}在${western.house10.rulerHouse}宫`,
    `${westernP.outerInnerGap}；命主星${westernP.chartRuler}`,
    peak.alignment === "split"
      ? "物质与心理全盛可能不同步——先分清你要的是成就感还是内在笃定"
      : `留意当下行运：${western.currentTransit.slice(0, 120)}`,
    `梦想场景「${DREAM_LOCATION_LABELS[survey.dreamLocation]}」可写入居住/创作环境设定`,
  ]
    .filter(Boolean)
    .join("；");

  const vedicAction = [
    `【吠陀·${vedicP.moonNakshatra}·${vedic.currentMahadasha.lord}大运 ${vedic.currentMahadasha.startYear}–${vedic.currentMahadasha.endYear}】`,
    vedicP.emotionalLayer,
    vedic.rahuKetuNote,
    `事业焦点：${vedic.d10CareerFocus}`,
    `巅峰感「${PEAK_ARRIVAL_LABELS[survey.peakStillAhead]}」→ ${
      survey.peakStillAhead === "yes"
        ? `把 ${golden} 当可见里程碑，现在约 ${peak.percentComplete}% 是在铺路`
        : survey.peakStillAhead === "no"
          ? "强调整合既有峰值，而非追逐下一个标签"
          : "允许不确定，用 Mahadasha 主题做小步验证"
    }`,
  ]
    .filter(Boolean)
    .join("；");

  const confusionLine = CONFUSION_ACTION[survey.biggestConfusion](useful).replace(
    "{{golden}}",
    golden,
  );

  const surveyAction = [
    `【问卷·${CONFUSION_LABELS[survey.biggestConfusion]}】${confusionLine}`,
    `你自述被误解：「${survey.misunderstoodAbout.slice(0, 80)}${survey.misunderstoodAbout.length > 80 ? "…" : ""}」——在全盛期把它练成可见优势，而非继续讨好误解你的人`,
    `你最怕「${fearSnippet}」：列出 3 条可执行的「建设清单」，每周完成 1 条，用行动稀释恐惧`,
  ].join("；");

  return [baziAction, westernAction, `${vedicAction}。${surveyAction}`];
}
