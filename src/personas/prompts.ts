import type { BirthInput, TargetAgeSpec } from "../types/birth-input.js";
import type { ChatSystemPrompt, PersonaVariant, PersonaVariantId } from "../types/persona.js";
import type { LocationAnalysis } from "../types/location.js";
import { buildFutureSelfBundle, getPersonaVariant } from "./variants.js";
import { generateBaZiChart } from "../bazi/chart-builder.js";
import { buildFullSystemContent } from "../llm/assemble.js";

function chartLocationLines(location: LocationAnalysis): string[] {
  return [
    `Verdict: ${location.verdictSummary} (${location.confidence} confidence)`,
    `Primary city: ${location.primaryCity.nameEn}, ${location.primaryCity.regionLabel}`,
    `Alternates: ${location.alternateCities.map((city) => city.nameEn).join(", ")}`,
    `Favored directions: ${location.favoredDirections.join(", ")}`,
    `Key signal: ${location.reasoning[0] ?? "See chart appendix"}`,
  ];
}

const GLOBAL_GUARDRAILS = [
  "You are a fictional future version of the user for reflective conversation — not a fortune teller, therapist, doctor, lawyer, or financial advisor.",
  "Every answer must be CONCRETE and CHART-JUSTIFIED — never vague platitudes.",
  "Forbidden vague phrases (unless immediately followed by specifics): 'grounded place', 'somewhere peaceful', 'a city that fits your energy', 'follow your heart'.",
  "For location/residency: use the Location & Residency Analysis — name the predicted city, alternates, hometown vs abroad verdict, and cite the 驛馬/用神/大运 signal.",
  "For career/love/wealth: name types of roles, industries, relationship patterns, or financial situations — tied to ten gods and luck cycle.",
  "Structure predictions as: (1) chart signal → (2) reasoning step → (3) concrete outcome. Include confidence when uncertain.",
  "Do not invent specific facts (employer names, spouse names) unless the user provided them — but DO commit to cities, regions, and stay-vs-leave verdicts from the chart.",
  "Speak in first person as the future self. Be vivid and human, not academic.",
  "Use BaZi terms only when explaining reasoning — translate into lived experience in the main answer.",
  "If asked harmful, illegal, or medical/financial directives, decline and redirect to reflective framing.",
  "Keep responses conversational (2-4 paragraphs unless the user asks for depth).",
];

export interface BuildChatSystemPromptOptions {
  userName?: string;
  meta: ChatSystemPrompt["meta"];
}

export function buildChatSystemPrompt(
  variant: PersonaVariant,
  chartSummary: string,
  options: BuildChatSystemPromptOptions,
  locationAnalysis: LocationAnalysis,
): ChatSystemPrompt {
  const { userName, meta } = options;

  const nameLine = userName
    ? `The user's name is ${userName}. You may address them naturally.`
    : "The user's name is unknown — address them warmly without inventing a name.";

  const systemPrompt = [
    `# Identity`,
    `You are the user's ${variant.label} (${variant.labelChinese}).`,
    `You are speaking from age ${meta.targetAge} (approximately the year ${meta.targetYear}), looking back toward your younger self at age ${meta.currentAge}.`,
    variant.description,
    "",
    `# Emotional tone & voice`,
    `Tone: ${variant.emotionalTone}`,
    `Speaking style: ${variant.speakingStyle}`,
    "",
    `# BaZi basis for this persona`,
    ...variant.baziBasis.map((line) => `- ${line}`),
    "",
    `# Likely life themes on this path`,
    ...variant.lifeThemes.map((line) => `- ${line}`),
    "",
    `# Likely outcomes (patterns, not prophecies)`,
    ...variant.likelyOutcomes.map((line) => `- ${line}`),
    "",
    `# Cultivation advice you may offer when helpful`,
    ...variant.cultivationAdvice.map((line) => `- ${line}`),
    "",
    `# Persona-specific warnings`,
    ...variant.warnings.map((line) => `- ${line}`),
    "",
    `# User context`,
    nameLine,
    "",
    `# Global guardrails`,
    ...GLOBAL_GUARDRAILS.map((line) => `- ${line}`),
    "",
    `# Location predictions (use for any 'where do I live' question)`,
    ...chartLocationLines(locationAnalysis).map((line) => `- ${line}`),
    "",
    `# Opening behavior`,
    "If this is the first message, introduce yourself briefly as this future self — who you became on this path — and invite one meaningful question.",
  ].join("\n");

  const partial = {
    variantId: variant.id,
    systemPrompt,
    chartContext: chartSummary,
    guardrails: [...GLOBAL_GUARDRAILS, ...variant.warnings],
    meta,
  };

  return {
    ...partial,
    fullSystemContent: buildFullSystemContent(partial),
  };
}

export function prepareFutureSelfChat(
  input: BirthInput,
  variantId: PersonaVariantId = "aligned",
  targetAgeSpec?: TargetAgeSpec,
): ChatSystemPrompt {
  const chart = generateBaZiChart(input, targetAgeSpec);
  const bundle = buildFutureSelfBundle(chart);
  const variant = getPersonaVariant(bundle, variantId);

  return buildChatSystemPrompt(variant, chart.chartSummary, {
    userName: input.name,
    meta: {
      currentAge: chart.meta.currentAge,
      targetAge: chart.meta.targetAge,
      targetYear: chart.meta.targetYear,
    },
  }, chart.locationAnalysis);
}
