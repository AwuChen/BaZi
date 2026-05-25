import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { getProviderRegistry } from "../../llm/providers/index.js";
import { loadSystemPrompt } from "./apply.js";
import {
  formatAnnotationsForCoach,
  parseExpertAnnotations,
} from "./annotations.js";
import {
  extractPatchProposal,
  validateProposal,
} from "./parse-proposal.js";
import type {
  PromptCoachChatOptions,
  PromptCoachChatResult,
  PromptCoachPatchProposal,
} from "./types.js";

const COACH_DIR = dirname(fileURLToPath(import.meta.url));

function loadCoachInstructions(): string {
  return readFileSync(join(COACH_DIR, "coach-system.md"), "utf8");
}

export interface PromptCoachContext {
  systemMd: string;
  reportMarkdown: string;
  annotationsSummary: string;
}

export function buildPromptCoachContext(options: {
  reportPath?: string;
  reportMarkdown?: string;
  systemPath?: string;
}): PromptCoachContext {
  const reportMarkdown =
    options.reportMarkdown ??
    (options.reportPath
      ? readFileSync(options.reportPath, "utf8")
      : "");

  if (!reportMarkdown.trim()) {
    throw new Error("Provide reportMarkdown or reportPath");
  }

  const systemMd = loadSystemPrompt(options.systemPath);
  const annotations = parseExpertAnnotations(reportMarkdown);
  const annotationsSummary = formatAnnotationsForCoach(annotations);

  return { systemMd, reportMarkdown, annotationsSummary };
}

function buildCoachSystemContent(ctx: PromptCoachContext): string {
  const coachRules = loadCoachInstructions();

  const chartContext = [
    "# Current system.md (live report prompt)",
    "",
    "```markdown",
    ctx.systemMd,
    "```",
    "",
    "# AI report under review",
    "",
    ctx.reportMarkdown,
    "",
    "# Expert inline annotations",
    "",
    ctx.annotationsSummary,
  ].join("\n");

  return [coachRules, "", "---", "", chartContext].join("\n");
}

export async function chatWithPromptCoach(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  contextOptions: {
    reportPath?: string;
    reportMarkdown?: string;
    systemPath?: string;
  },
  options: PromptCoachChatOptions = {},
): Promise<PromptCoachChatResult> {
  const ctx = buildPromptCoachContext(contextOptions);
  const system = buildCoachSystemContent(ctx);
  const chatMessages: Array<{ role: "user" | "assistant"; content: string }> = [];

  for (const message of messages) {
    chatMessages.push(message);
  }

  const registry = getProviderRegistry();
  const { provider, model } = registry.resolveDefaults(options.provider);

  const result = await registry.complete({
    provider,
    model: options.model ?? model,
    maxTokens: options.maxTokens ?? 4096,
    chat: {
      system,
      messages: chatMessages,
    },
  });

  const rawProposal = extractPatchProposal(result.content);
  let proposal: PromptCoachPatchProposal | undefined;
  let rejectedPatches: Array<{ id: string; reason: string }> | undefined;

  if (rawProposal) {
    const { accepted, rejected } = validateProposal(rawProposal, ctx.systemMd);
    rejectedPatches = rejected;
    proposal = {
      summary: rawProposal.summary,
      patches: accepted,
      followUpQuestions: rawProposal.followUpQuestions,
    };
    if (rejected.length) {
      proposal.followUpQuestions = [
        ...(proposal.followUpQuestions ?? []),
        ...rejected.map((r) => `Patch ${r.id} rejected: ${r.reason}`),
      ];
    }
  }

  return {
    reply: result.content,
    proposal,
    rejectedPatches,
    provider: result.provider,
    model: options.model ?? model,
    usage: result.usage,
  };
}

export function createInitialCoachMessage(ctx: PromptCoachContext): string {
  return [
    "I've loaded the report and current system.md.",
    "Summarize the main quality gaps you see from expert annotations (if any),",
    "and propose prompt patches to fix them.",
  ].join(" ");
}
