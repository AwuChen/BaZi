import type { ManifestationSectionId } from "../sections.js";

export interface ExpertAnnotation {
  sectionId?: ManifestationSectionId;
  sectionTitle?: string;
  line?: number;
  comment: string;
  raw: string;
}

export interface PromptPatch {
  id: string;
  action: "insert_after" | "insert_before" | "replace_block" | "append_end";
  /** Exact substring in system.md; empty for append_end */
  anchor: string;
  /** New markdown to insert or use as replacement */
  content: string;
  rationale: string;
  /** Which report section motivated this patch */
  relatedSection?: ManifestationSectionId;
  confidence: "high" | "medium" | "low";
}

export interface PromptCoachPatchProposal {
  summary: string;
  patches: PromptPatch[];
  followUpQuestions?: string[];
}

export interface PromptCoachChatOptions {
  reportPath?: string;
  reportMarkdown?: string;
  annotationsPath?: string;
  systemPath?: string;
  provider?: "openai" | "anthropic";
  model?: string;
  maxTokens?: number;
}

export interface PromptCoachChatResult {
  reply: string;
  proposal?: PromptCoachPatchProposal;
  rejectedPatches?: Array<{ id: string; reason: string }>;
  provider: string;
  model: string;
  usage?: { inputTokens?: number; outputTokens?: number };
}

export interface ApplyPatchesResult {
  applied: number;
  backupPath: string;
  systemPath: string;
  skipped: Array<{ id: string; reason: string }>;
}
