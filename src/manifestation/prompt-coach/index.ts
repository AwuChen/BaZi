export {
  chatWithPromptCoach,
  buildPromptCoachContext,
  createInitialCoachMessage,
} from "./chat.js";
export {
  applyPromptPatches,
  loadSystemPrompt,
} from "./apply.js";
export {
  parseExpertAnnotations,
  formatAnnotationsForCoach,
} from "./annotations.js";
export {
  extractPatchProposal,
  validatePatch,
  validateProposal,
} from "./parse-proposal.js";
export type {
  ExpertAnnotation,
  PromptPatch,
  PromptCoachPatchProposal,
  PromptCoachChatOptions,
  PromptCoachChatResult,
  ApplyPatchesResult,
} from "./types.js";
