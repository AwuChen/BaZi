import type { BaZiChart } from "../types/chart.js";
import { BRANCH_ELEMENT, STEM_ELEMENT, type Element } from "@4n6h4x0r/stem-branch";

const ELEMENT_ZH: Record<Element, string> = {
  木: "木",
  火: "火",
  土: "土",
  金: "金",
  水: "水",
};

export interface BaZiPersonalitySignals {
  dayMasterPortrait: string;
  strength: string;
  monthSeasonNote: string;
  pillarTenGods: string;
  officerNote: string;
  tenGodSummary: string;
  coreTensionHint: string;
}

const MONTH_BRANCH_SEASON: Record<string, string> = {
  寅: "寅月（虎月）木火之月",
  卯: "卯月（兔月）木旺之月",
  辰: "辰月（龙月）湿土之月",
  巳: "巳月（蛇月）火炎之月",
  午: "午月（马月）火旺之月",
  未: "未月（羊月）燥土之月",
  申: "申月（猴月）金旺之月",
  酉: "酉月（鸡月）金旺之月",
  戌: "戌月（狗月）燥土之月",
  亥: "亥月（猪月）水旺之月",
  子: "子月（鼠月）水旺之月",
  丑: "丑月（牛月）湿土之月",
};

function countTenGods(chart: BaZiChart): Map<string, number> {
  const counts = new Map<string, number>();
  const bump = (god: string) => counts.set(god, (counts.get(god) ?? 0) + 1);

  for (const reading of chart.pillarReadings) {
    if (reading.stemTenGod !== "日主") bump(reading.stemTenGod);
    for (const hidden of reading.hiddenStems) bump(hidden.tenGod);
  }
  return counts;
}

function findOfficerOnStems(chart: BaZiChart): string {
  const hits: string[] = [];
  for (const reading of chart.pillarReadings) {
    if (reading.stemTenGod === "正官" || reading.stemTenGod === "七殺") {
      const label =
        reading.position === "month"
          ? "月干"
          : reading.position === "hour"
            ? "时干"
            : `${reading.position}柱天干`;
      hits.push(`${label}${reading.stem}${reading.stemTenGod}`);
    }
    for (const hidden of reading.hiddenStems) {
      if (hidden.tenGod === "正官" || hidden.tenGod === "七殺") {
        hits.push(`${reading.position}柱藏${hidden.stem}${hidden.tenGod}`);
      }
    }
  }
  if (hits.length >= 2) {
    return `官星透/藏：${hits.join("、")} — 规则/外界期待/自我要求（多现）`;
  }
  if (hits.length === 1) return `官星：${hits[0]}`;
  return "无明透官星 — 以十神比例与大运论结构压力";
}

function dayMasterMetaphor(element: string, stem: string): string {
  const yin = ["乙", "丁", "己", "辛", "癸"].includes(stem);
  const polarity = yin ? "阴" : "阳";
  const metaphors: Record<string, string> = {
    金: yin
      ? "精致金属意象 — 审美感知、打磨出来的品质"
      : "矿石意象 — 刚直、决断",
    木: yin ? "藤蔓柔韧" : "乔木进取",
    火: yin ? "烛火细腻" : "太阳热情",
    土: yin ? "田园包容" : "山岳稳重",
    水: yin ? "雨露深沉" : "江河变通",
  };
  return `${stem}${ELEMENT_ZH[element as Element] ?? element}（${polarity}${ELEMENT_ZH[element as Element] ?? element}）— ${metaphors[element] ?? "日主底色"}`;
}

export function buildBaZiPersonalitySignals(
  chart: BaZiChart,
): BaZiPersonalitySignals {
  const dm = chart.dayMasterAnalysis;
  const month = chart.pillarReadings.find((r) => r.position === "month");
  const monthBranch = month?.branch ?? "—";
  const monthElement = month ? BRANCH_ELEMENT[month.branch] : null;
  const dmElement = dm.dayMasterElement;

  const seasonLabel = MONTH_BRANCH_SEASON[monthBranch] ?? `${monthBranch}月`;
  let monthNote = `${seasonLabel}`;
  if (monthElement && monthElement !== dmElement) {
    monthNote += `，对${ELEMENT_ZH[dmElement]}日主形成季节挑战（环境逼出品质）`;
  }

  const pillarLines = chart.pillarReadings
    .filter((r) => r.position !== "day")
    .map((r) => {
      const hidden = r.hiddenStems
        .slice(0, 2)
        .map((h) => `${h.stem}(${h.tenGod})`)
        .join("、");
      return `${r.position === "year" ? "年" : r.position === "month" ? "月" : "时"}柱 ${r.stemBranch} · 天干${r.stemTenGod}${hidden ? ` · 藏干${hidden}` : ""}`;
    });

  const counts = countTenGods(chart);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const tenGodSummary = sorted
    .slice(0, 5)
    .map(([god, n]) => `${god}×${n}`)
    .join("、");

  const officer = (counts.get("正官") ?? 0) + (counts.get("七殺") ?? 0);
  const output = (counts.get("食神") ?? 0) + (counts.get("傷官") ?? 0);
  const companion = (counts.get("比肩") ?? 0) + (counts.get("劫財") ?? 0);

  let tension = "交叉十神与西方日-月/上升相位定核心矛盾";
  if (officer >= 2 && output >= 1) {
    tension =
      "官星/规则面（外在优秀、守序）vs 食伤/创意面（想打破规则、自我表达）— 命名这对张力";
  } else if (officer >= 2) {
    tension =
      "官星旺 → 外表循规蹈矩 vs 内核 — 用西方太阳-天王星/冥王星相位、Vedic Rahu 验证";
  } else if (companion >= 2 && officer === 0) {
    tension = "比劫旺 → 独立竞争 vs 合作需求 — 用月亮/第7宫验证关系模式";
  } else if (output >= 2) {
    tension = "食伤旺 → 表达欲强 vs 现实结构 — 用 MC/第10宫验证出口";
  }

  const strengthZh =
    dm.strength === "strong"
      ? "身强"
      : dm.strength === "weak"
        ? "身弱"
        : "中和";
  const strength = `${strengthZh}（${dm.strengthReasons.slice(0, 2).join("；")}）`;

  return {
    dayMasterPortrait: dayMasterMetaphor(ELEMENT_ZH[dmElement], dm.dayMaster),
    strength,
    monthSeasonNote: monthNote,
    pillarTenGods: pillarLines.join(" · "),
    officerNote: findOfficerOnStems(chart),
    tenGodSummary,
    coreTensionHint: tension,
  };
}

export function formatBaZiPersonalitySignals(
  signals: BaZiPersonalitySignals,
): string {
  return [
    `- 日主画像：${signals.dayMasterPortrait}`,
    `- 身强/弱：${signals.strength}`,
    `- 月令：${signals.monthSeasonNote}`,
    `- 年月时柱十神：${signals.pillarTenGods}`,
    `- ${signals.officerNote}`,
    `- 十神结构：${signals.tenGodSummary}`,
    `- 核心矛盾提示：${signals.coreTensionHint}`,
  ].join("\n");
}
