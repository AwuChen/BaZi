import type { PromptCoachPatchProposal, PromptPatch } from "./types.js";
import { MANIFESTATION_SECTIONS } from "../sections.js";

const PATCH_FENCE = /```json prompt-patches\s*([\s\S]*?)```/i;

const INSTRUCTION_VERBS =
  /(?:must|should|require|avoid|never|target|必须|应该|应|需要|务必|禁止|不得|不要|每节|每一节|至少|确保|包含)/i;

const REPORT_PROSE_PATTERNS = [
  /^你的全盛时期/,
  /^在人群里，你是/,
  /^Imagine yourself/i,
  /^At \d+ years old/i,
];

export function extractPatchProposal(
  assistantReply: string,
): PromptCoachPatchProposal | undefined {
  const match = assistantReply.match(PATCH_FENCE);
  if (!match?.[1]) return undefined;

  try {
    const parsed = JSON.parse(match[1]) as PromptCoachPatchProposal;
    if (!parsed.patches || !Array.isArray(parsed.patches)) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

export function validatePatch(
  patch: PromptPatch,
  systemMd: string,
): { valid: boolean; reason?: string } {
  if (!patch.content?.trim()) {
    return { valid: false, reason: "empty content" };
  }
  if (patch.content.length > 2000) {
    return { valid: false, reason: "content too long — keep instructions concise" };
  }

  for (const pattern of REPORT_PROSE_PATTERNS) {
    if (pattern.test(patch.content.trim())) {
      return { valid: false, reason: "looks like report prose, not prompt instruction" };
    }
  }

  if (!INSTRUCTION_VERBS.test(patch.content)) {
    return {
      valid: false,
      reason: "content should be imperative instructions (must/应该/禁止/每节…)",
    };
  }

  if (patch.action !== "append_end" && !patch.anchor?.trim()) {
    return { valid: false, reason: "anchor required for this action" };
  }

  if (
    patch.action !== "append_end" &&
    patch.anchor &&
    !systemMd.includes(patch.anchor)
  ) {
    return { valid: false, reason: `anchor not found in system.md: ${patch.anchor.slice(0, 60)}…` };
  }

  if (
    patch.relatedSection &&
    !MANIFESTATION_SECTIONS.includes(patch.relatedSection)
  ) {
    return { valid: false, reason: "invalid relatedSection" };
  }

  return { valid: true };
}

export function validateProposal(
  proposal: PromptCoachPatchProposal,
  systemMd: string,
): { accepted: PromptPatch[]; rejected: Array<{ id: string; reason: string }> } {
  const accepted: PromptPatch[] = [];
  const rejected: Array<{ id: string; reason: string }> = [];

  for (const patch of proposal.patches) {
    const result = validatePatch(patch, systemMd);
    if (result.valid) accepted.push(patch);
    else rejected.push({ id: patch.id, reason: result.reason ?? "invalid" });
  }

  return { accepted, rejected };
}
