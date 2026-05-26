export {
  generateManifestationReport,
} from "./generate.js";
export { buildManifestationBundle } from "./bundle.js";
export { compileManifestationCharts } from "./charts/compile.js";
export { synthesizePeakEra } from "./peak/synthesize.js";
export {
  parseManifestationReport,
  sectionsToMarkdown,
  loadManifestationPrompt,
} from "./parse.js";
export {
  MANIFESTATION_SECTIONS,
  SECTION_TITLES,
  SECTION_HEADINGS,
  type ManifestationSectionId,
} from "./sections.js";
export type {
  ManifestationBundle,
  PeakEraSynthesis,
  SystemPeakWindow,
  CategorySignals,
  GenerateManifestationOptions,
  GenerateManifestationResult,
} from "./types.js";
export type { LLMUsageCost } from "../llm/usage-cost.js";
export {
  chatWithPromptCoach,
  buildPromptCoachContext,
  applyPromptPatches,
  loadSystemPrompt,
  parseExpertAnnotations,
  formatAnnotationsForCoach,
  extractPatchProposal,
  validateProposal,
} from "./prompt-coach/index.js";
export type {
  ExpertAnnotation,
  PromptPatch,
  PromptCoachPatchProposal,
  PromptCoachChatOptions,
  PromptCoachChatResult,
  ApplyPatchesResult,
} from "./prompt-coach/types.js";
