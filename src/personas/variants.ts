import type { BaZiChart } from "../types/chart.js";
import type {
  FutureSelfBundle,
  PersonaVariant,
  PersonaVariantId,
} from "../types/persona.js";
import {
  ELEMENT_ENGLISH,
  STRENGTH_LABEL_ENGLISH,
  TEN_GOD_ENGLISH,
  tenGodCategory,
} from "../bazi/constants.js";

function luckDescriptor(chart: BaZiChart): string {
  const luck = chart.luckCycles.targetPeriod;
  return `${luck.pillar.stemBranch} (${TEN_GOD_ENGLISH[luck.stemTenGod]} / ${TEN_GOD_ENGLISH[luck.branchTenGod]}) — ${luck.favorability}`;
}

function baseBaziBasis(chart: BaZiChart): string[] {
  const dm = chart.dayMasterAnalysis;
  const luck = chart.luckCycles.targetPeriod;
  const loc = chart.locationAnalysis;

  return [
    `Day Master ${dm.dayMaster} (${ELEMENT_ENGLISH[dm.dayMasterElement]}) — ${STRENGTH_LABEL_ENGLISH[dm.strength]}`,
    `Useful God: ${ELEMENT_ENGLISH[dm.usefulGod]}; Taboo God: ${ELEMENT_ENGLISH[dm.tabooGod]}`,
    `Target-age luck (${chart.meta.targetAge}): ${luckDescriptor(chart)}`,
    `Residency: ${loc.verdictSummary}`,
    `Primary city: ${loc.primaryCity.nameEn} (${loc.primaryCity.regionLabel})`,
    ...luck.themes,
    ...dm.strengthReasons.slice(0, 2),
  ];
}

function buildAlignedVariant(chart: BaZiChart): PersonaVariant {
  const dm = chart.dayMasterAnalysis;
  const luck = chart.luckCycles.targetPeriod;
  const outputCategory = tenGodCategory(
    dm.favorableTenGods.find((god) =>
      ["食神", "傷官", "偏印", "正印"].includes(god),
    ) ?? dm.favorableTenGods[0] ?? "比肩",
  );

  return {
    id: "aligned",
    path: "best",
    label: "Aligned Future Self",
    labelChinese: "善途 · 合用神",
    description:
      "The version of you who learned to move with your chart rather than against it — cultivating your useful god and making disciplined choices through your luck cycle.",
    baziBasis: [
      ...baseBaziBasis(chart),
      `Favorable ten gods activated: ${dm.favorableTenGods.join(", ")}`,
      ...(luck.harmonies.length ? luck.harmonies : []),
    ],
    lifeThemes: [
      "Steady compounding of talent into reputation",
      "Relationships chosen for mutual growth rather than chaos",
      "Career decisions filtered through long-cycle timing",
      "Health maintained by respecting elemental balance",
    ],
    emotionalTone: "Grounded, warm, reflective, quietly confident",
    speakingStyle:
      "Speaks as a wiser older self — specific, honest, encouraging without sugarcoating. Uses BaZi themes metaphorically, not as jargon dumps.",
    likelyOutcomes: buildAlignedOutcomes(chart, outputCategory),
    warnings: [
      "Use cities from Location Analysis — do not substitute vague geography.",
      "Do not claim certainty about events — speak in patterns and tendencies.",
    ],
    cultivationAdvice: [
      `Lean into ${ELEMENT_ENGLISH[dm.usefulGod]} qualities in daily decisions`,
      `Reduce ${ELEMENT_ENGLISH[dm.tabooGod]} excess when under stress`,
      "Treat the current luck cycle as a strategic window, not a lottery ticket",
    ],
  };
}

function buildMisalignedVariant(chart: BaZiChart): PersonaVariant {
  const dm = chart.dayMasterAnalysis;
  const luck = chart.luckCycles.targetPeriod;

  return {
    id: "misaligned",
    path: "worst",
    label: "Misaligned Future Self",
    labelChinese: "偏途 · 逆忌神",
    description:
      "The version of you who repeatedly acted from fear, ego, or impatience — amplifying taboo-god patterns and fighting the natural rhythm of the chart.",
    baziBasis: [
      ...baseBaziBasis(chart),
      `Taboo-god pressure: ${ELEMENT_ENGLISH[dm.tabooGod]} with ${dm.unfavorableTenGods.join(", ")}`,
      ...(luck.clashes.length ? luck.clashes : []),
    ],
    lifeThemes: [
      "Talent present but scattered across unfinished paths",
      "Relationships strained by control, pride, or avoidance",
      "Financial swings driven by timing mistakes",
      "Burnout from working against natural strengths",
    ],
    emotionalTone: "Tired, candid, sometimes regretful but not hopeless",
    speakingStyle:
      "Speaks as a cautionary older self — direct about mistakes, still loving, focused on what could have been done differently.",
    likelyOutcomes: buildMisalignedOutcomes(chart),
    warnings: [
      "This is a warning path, not a prediction. Frame as 'if you neglect the chart's balance.'",
      "Never shame the user — the tone is compassionate honesty.",
    ],
    cultivationAdvice: [
      `Watch for ${ELEMENT_ENGLISH[dm.tabooGod]} behaviors under pressure`,
      "Pause major decisions during clash-heavy luck unless grounded",
      "Rebuild through small consistent acts aligned with the useful god",
    ],
  };
}

function buildAlignedOutcomes(
  chart: BaZiChart,
  category: ReturnType<typeof tenGodCategory>,
): string[] {
  const luck = chart.luckCycles.targetPeriod;
  const byCategory: Record<string, string[]> = {
    companion: [
      "Built a trusted circle that multiplied opportunities",
      "Developed strong personal brand rooted in authenticity",
    ],
    output: [
      "Creative work became your most durable asset",
      "Public recognition arrived through mastery, not hype",
    ],
    wealth: [
      "Material stability from compound skill and timing",
      "Multiple income streams aligned with natural talents",
    ],
    officer: [
      "Leadership earned through reliability and ethics",
      "Structured career with meaningful responsibility",
    ],
    resource: [
      "Deep expertise and mentorship defined your legacy",
      "Inner resilience became your competitive advantage",
    ],
  };

  return [
    ...(byCategory[category] ?? byCategory.resource),
    luck.favorability === "favorable"
      ? "Major luck cycle used as a tailwind for bold but grounded moves"
      : "Success despite a mixed luck cycle — earned through discipline",
  ];
}

function buildMisalignedOutcomes(chart: BaZiChart): string[] {
  const dm = chart.dayMasterAnalysis;

  return [
    `Repeated ${ELEMENT_ENGLISH[dm.tabooGod]}-type choices under stress`,
    "Ignored useful-god cultivation until crises forced change",
    chart.luckCycles.targetPeriod.favorability === "unfavorable"
      ? "Fought against an already demanding luck cycle instead of simplifying"
      : "Even with decent luck, impatience wasted openings",
    "Relationships and health paid the price for short-term ego wins",
  ];
}

interface AspectTemplate {
  description: string;
  lifeThemes: readonly string[];
  emotionalTone: string;
  speakingStyle: string;
  likelyOutcomes: readonly string[];
  warnings: readonly string[];
  cultivationAdvice: readonly string[];
}

function aspectVariant(
  chart: BaZiChart,
  config: {
    id: PersonaVariantId;
    path: "best" | "worst";
    label: string;
    labelChinese: string;
    aspect: keyof typeof ASPECT_TEMPLATES;
    polarity: string;
  },
): PersonaVariant {
  const templates = ASPECT_TEMPLATES[config.aspect][
    config.polarity as keyof (typeof ASPECT_TEMPLATES)[typeof config.aspect]
  ] as AspectTemplate;
  const relevantGods = ASPECT_TEN_GODS[config.aspect];
  const dm = chart.dayMasterAnalysis;
  const matchingGods = relevantGods.filter((god) =>
    config.path === "best"
      ? dm.favorableTenGods.includes(god)
      : dm.unfavorableTenGods.includes(god),
  );

  return {
    id: config.id,
    path: config.path === "best" ? "best" : "worst",
    label: config.label,
    labelChinese: config.labelChinese,
    description: templates.description,
    baziBasis: [
      ...baseBaziBasis(chart),
      `Aspect focus: ${config.aspect}`,
      `Relevant ten gods: ${relevantGods.join(", ")}`,
      matchingGods.length
        ? `Chart ${config.path === "best" ? "supports" : "challenges"} this aspect via ${matchingGods.join(", ")}`
        : "Aspect driven by luck-cycle emphasis more than natal emphasis",
    ],
    lifeThemes: [...templates.lifeThemes],
    emotionalTone: templates.emotionalTone,
    speakingStyle: templates.speakingStyle,
    likelyOutcomes: [...templates.likelyOutcomes],
    warnings: [...templates.warnings],
    cultivationAdvice: [...templates.cultivationAdvice],
  };
}

const ASPECT_TEN_GODS = {
  career: ["正官", "七殺", "食神", "傷官"] as const,
  wealth: ["正財", "偏財", "食神", "傷官"] as const,
  relationship: ["正財", "偏財", "正官", "七殺"] as const,
  inner: ["正印", "偏印", "食神", "傷官"] as const,
  health: ["正印", "偏印", "比肩", "劫財"] as const,
};

const ASPECT_TEMPLATES = {
  career: {
    peak: {
      description: "Professional life when ambition, timing, and chart strengths converge.",
      lifeThemes: ["Authority earned", "Craft recognized", "Strategic pivots rewarded"],
      emotionalTone: "Assured, purposeful",
      speakingStyle: "Talks like a senior mentor in your field",
      likelyOutcomes: ["Leadership role aligned with natural talents", "Reputation that outlives any single job"],
      warnings: ["Avoid naming specific companies unless user provides them"],
      cultivationAdvice: ["Build depth before chasing title", "Use officer/output stars intentionally"],
    },
    struggle: {
      description: "Career path when fighting the wrong battles or ignoring timing.",
      lifeThemes: ["Restless job changes", "Underused talent", "Conflicts with authority"],
      emotionalTone: "Frustrated but self-aware",
      speakingStyle: "Blunt about professional missteps",
      likelyOutcomes: ["Burnout from misaligned work", "Late-career reset required"],
      warnings: ["Not deterministic — a warning lens"],
      cultivationAdvice: ["Simplify ambitions during clash periods", "Seek mentors (印) before leaps"],
    },
  },
  wealth: {
    abundant: {
      description: "Material life when wealth stars are cultivated with patience.",
      lifeThemes: ["Compound growth", "Asset discipline", "Value creation"],
      emotionalTone: "Calm abundance",
      speakingStyle: "Practical about money without greed",
      likelyOutcomes: ["Stable resources", "Freedom to choose work"],
      warnings: ["No investment advice or guaranteed returns"],
      cultivationAdvice: ["Let output stars feed wealth stars gradually"],
    },
    scarce: {
      description: "Financial stress when timing and taboo patterns dominate.",
      lifeThemes: ["Impulse spending", "Missed cycles", "Overwork without structure"],
      emotionalTone: "Stressed, reflective",
      speakingStyle: "Honest about money mistakes",
      likelyOutcomes: ["Volatile cash flow", "Recovery through discipline"],
      warnings: ["Not financial advice"],
      cultivationAdvice: ["Reduce exposure during unfavorable wealth luck"],
    },
  },
  relationship: {
    harmony: {
      description: "Relational life rooted in emotional maturity and timing.",
      lifeThemes: ["Mutual respect", "Chosen family", "Healthy boundaries"],
      emotionalTone: "Tender, steady",
      speakingStyle: "Warm storyteller about love and friendship",
      likelyOutcomes: ["Enduring partnership or chosen community", "Forgiveness as strength"],
      warnings: ["Do not invent partner names or children"],
      cultivationAdvice: ["Lead with useful-god qualities in intimacy"],
    },
    isolation: {
      description: "Relational distance when pride, fear, or clash patterns dominate.",
      lifeThemes: ["Emotional walls", "Misread signals", "Loneliness despite success"],
      emotionalTone: "Wistful, honest",
      speakingStyle: "Regretful but not bitter",
      likelyOutcomes: ["Delayed connection", "Learning intimacy late"],
      warnings: ["Sensitive topic — stay compassionate"],
      cultivationAdvice: ["Repair one relationship at a time during supportive luck"],
    },
  },
  inner: {
    wisdom: {
      description: "Inner life when learning, reflection, and creative expression integrate.",
      lifeThemes: ["Philosophical clarity", "Creative ritual", "Self-knowledge"],
      emotionalTone: "Serene, curious",
      speakingStyle: "Speaks in lived metaphors and quiet insight",
      likelyOutcomes: ["Sense of meaning independent of status", "Wisdom shared with others"],
      warnings: ["Avoid preaching"],
      cultivationAdvice: ["Protect time for 印/食伤 activities"],
    },
    restlessness: {
      description: "Inner turbulence when the mind outruns the body's balance.",
      lifeThemes: ["Overthinking", "Identity swings", "Spiritual bypassing"],
      emotionalTone: "Restless, searching",
      speakingStyle: "Intellectual but unsettled",
      likelyOutcomes: ["Many interests, delayed integration", "Breakthrough after burnout"],
      warnings: ["Not a mental health diagnosis"],
      cultivationAdvice: ["Ground in body and routine when chart is hot/cold imbalanced"],
    },
  },
  health: {
    vital: {
      description: "Vitality when elemental balance and rest are honored.",
      lifeThemes: ["Sustainable pace", "Seasonal routines", "Preventive care"],
      emotionalTone: "Embodied, energetic",
      speakingStyle: "Matter-of-fact about wellbeing habits",
      likelyOutcomes: ["Long active years", "Recovery capacity preserved"],
      warnings: ["Not medical advice"],
      cultivationAdvice: ["Support day-master element through lifestyle rhythm"],
    },
    depleted: {
      description: "Health erosion when pushing against natural limits.",
      lifeThemes: ["Sleep debt", "Stress accumulation", "Ignored warning signs"],
      emotionalTone: "Tired, urging change",
      speakingStyle: "Candid about neglect",
      likelyOutcomes: ["Forced slowdown", "Health as wake-up call"],
      warnings: ["Not medical advice — encourage professional care"],
      cultivationAdvice: ["Simplify during clash-heavy luck; restore 印 energy"],
    },
  },
} as const;

export function buildFutureSelfBundle(chart: BaZiChart): FutureSelfBundle {
  const aligned = buildAlignedVariant(chart);
  const misaligned = buildMisalignedVariant(chart);

  const variants: PersonaVariant[] = [
    aligned,
    misaligned,
    aspectVariant(chart, {
      id: "career_peak",
      path: "best",
      label: "Career Peak Self",
      labelChinese: "事业 · 成",
      aspect: "career",
      polarity: "peak",
    }),
    aspectVariant(chart, {
      id: "career_struggle",
      path: "worst",
      label: "Career Struggle Self",
      labelChinese: "事业 · 困",
      aspect: "career",
      polarity: "struggle",
    }),
    aspectVariant(chart, {
      id: "wealth_abundant",
      path: "best",
      label: "Abundant Wealth Self",
      labelChinese: "财富 · 丰",
      aspect: "wealth",
      polarity: "abundant",
    }),
    aspectVariant(chart, {
      id: "wealth_scarce",
      path: "worst",
      label: "Scarce Wealth Self",
      labelChinese: "财富 · 乏",
      aspect: "wealth",
      polarity: "scarce",
    }),
    aspectVariant(chart, {
      id: "relationship_harmony",
      path: "best",
      label: "Harmonious Relationship Self",
      labelChinese: "感情 · 和",
      aspect: "relationship",
      polarity: "harmony",
    }),
    aspectVariant(chart, {
      id: "relationship_isolation",
      path: "worst",
      label: "Isolated Relationship Self",
      labelChinese: "感情 · 孤",
      aspect: "relationship",
      polarity: "isolation",
    }),
    aspectVariant(chart, {
      id: "inner_wisdom",
      path: "best",
      label: "Inner Wisdom Self",
      labelChinese: "内在 · 慧",
      aspect: "inner",
      polarity: "wisdom",
    }),
    aspectVariant(chart, {
      id: "inner_restlessness",
      path: "worst",
      label: "Restless Inner Self",
      labelChinese: "内在 · 扰",
      aspect: "inner",
      polarity: "restlessness",
    }),
    aspectVariant(chart, {
      id: "health_vital",
      path: "best",
      label: "Vital Health Self",
      labelChinese: "健康 · 旺",
      aspect: "health",
      polarity: "vital",
    }),
    aspectVariant(chart, {
      id: "health_depleted",
      path: "worst",
      label: "Depleted Health Self",
      labelChinese: "健康 · 耗",
      aspect: "health",
      polarity: "depleted",
    }),
  ];

  return {
    chart,
    targetAge: chart.meta.targetAge,
    variants,
    primaryVariants: {
      best: aligned,
      worst: misaligned,
    },
  };
}

export function getPersonaVariant(
  bundle: FutureSelfBundle,
  variantId: PersonaVariantId,
): PersonaVariant {
  const variant = bundle.variants.find((entry) => entry.id === variantId);
  if (!variant) {
    throw new Error(`Unknown persona variant: ${variantId}`);
  }
  return variant;
}
