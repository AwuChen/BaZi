#!/usr/bin/env tsx
/**
 * Prompt Coach — expert reviews a report, chats to refine system.md.
 *
 * Annotate report inline: [EXPERT: section G needs more chart references]
 *
 * npm run prompt-coach -- --report report_claude.md
 * npm run prompt-coach -- --report report_claude.md --message "Sections vary too much in chart density"
 * npm run prompt-coach -- --apply eval-runs/prompt-coach/latest-proposal.json
 */

import { createInterface } from "node:readline/promises";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { stdin as input, stdout as output } from "node:process";
import {
  applyPromptPatches,
  chatWithPromptCoach,
  buildPromptCoachContext,
  parseExpertAnnotations,
  type PromptCoachPatchProposal,
} from "../src/manifestation/prompt-coach/index.js";

const PROPOSE_MESSAGE = [
  "Please review my feedback and the report.",
  "Summarize the main quality gaps, then propose prompt patches to fix them.",
].join(" ");

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}

function printProposal(
  proposal: PromptCoachPatchProposal | undefined,
  rejected?: Array<{ id: string; reason: string }>,
): boolean {
  if (rejected?.length) {
    console.log("\n── Rejected patches (not applied) ──");
    for (const r of rejected) {
      console.log(`  [${r.id}] ${r.reason}`);
    }
  }

  if (!proposal?.patches.length) {
    console.log(
      "\n(No validated patches yet — keep chatting, or type /propose when ready.)\n",
    );
    return false;
  }

  console.log("\n── Validated patches (review before applying) ──");
  console.log(proposal.summary);
  for (const p of proposal.patches) {
    console.log(`\n[${p.id}] ${p.action} · ${p.confidence}`);
    console.log(`  anchor: ${p.anchor.slice(0, 80)}${p.anchor.length > 80 ? "…" : ""}`);
    console.log(`  rationale: ${p.rationale}`);
    console.log(`  content preview: ${p.content.slice(0, 120).replace(/\n/g, " ")}…`);
  }
  console.log(
    "\nReview the patches above. When ready, type /apply to write them to system.md (creates .bak backup).\n",
  );
  return true;
}

async function runApply(proposalPath: string): Promise<void> {
  const proposal = JSON.parse(readFileSync(proposalPath, "utf8")) as PromptCoachPatchProposal;
  const result = applyPromptPatches(proposal.patches);
  console.log(`Applied ${result.applied} patch(es) → ${result.systemPath}`);
  console.log(`Backup: ${result.backupPath}`);
  if (result.skipped.length) {
    console.log("Skipped:", result.skipped);
  }
}

async function main(): Promise<void> {
  const applyPath = arg("--apply");
  if (applyPath) {
    await runApply(applyPath);
    return;
  }

  const reportPath = arg("--report");
  if (!reportPath) {
    console.error(`Usage:
  npm run prompt-coach -- --report report_claude.md
  npm run prompt-coach -- --report report_claude.md --message "your feedback"
  npm run prompt-coach -- --apply eval-runs/prompt-coach/latest-proposal.json

Annotate the report with inline notes:
  [EXPERT: Section D is too thin on chart references compared to A]

Commands in chat: /propose  /patches  /apply  /save  /quit

Workflow: chat first → /propose when ready → review patches → /apply
`);
    process.exit(1);
  }

  const oneShot = arg("--message");
  const ctx = buildPromptCoachContext({ reportPath });
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
  let lastProposal: PromptCoachPatchProposal | undefined;
  let lastRejected: Array<{ id: string; reason: string }> | undefined;
  let applyReady = false;
  const outDir = "eval-runs/prompt-coach";
  mkdirSync(outDir, { recursive: true });

  async function turn(userContent: string): Promise<void> {
    applyReady = false;
    messages.push({ role: "user", content: userContent });
    const result = await chatWithPromptCoach(messages, { reportPath });
    messages.push({ role: "assistant", content: result.reply });
    lastProposal = result.proposal;
    lastRejected = result.rejectedPatches;
    console.log("\n" + result.reply + "\n");
    applyReady = printProposal(result.proposal, result.rejectedPatches);
    if (result.proposal?.patches.length) {
      writeFileSync(
        join(outDir, "latest-proposal.json"),
        JSON.stringify(result.proposal, null, 2),
      );
    }
  }

  if (oneShot) {
    await turn(oneShot);
    return;
  }

  console.log(`Prompt Coach · report: ${reportPath}`);
  console.log(`Annotations: ${parseExpertAnnotations(ctx.reportMarkdown).length} found`);
  console.log(
    "Chat with the coach about the report. When you want prompt changes, type /propose.\n" +
      "Commands: /propose  /patches  /apply  /save  /quit\n",
  );

  const rl = createInterface({ input, output });
  while (true) {
    const line = (await rl.question("expert> ")).trim();
    if (!line) continue;
    if (line === "/quit" || line === "/q") break;
    if (line === "/propose") {
      await turn(PROPOSE_MESSAGE);
      continue;
    }
    if (line === "/patches") {
      if (!lastProposal?.patches.length) {
        console.log("No validated patches yet. Type /propose or ask the coach to suggest prompt changes.");
        continue;
      }
      applyReady = printProposal(lastProposal, lastRejected);
      continue;
    }
    if (line === "/apply") {
      if (!applyReady || !lastProposal?.patches.length) {
        console.log("Nothing to apply yet.");
        console.log("Chat first, then /propose. Review validated patches, then /apply.");
        if (lastRejected?.length) {
          console.log("Last proposal had rejected patches — see reasons in the coach reply above.");
        }
        continue;
      }
      const result = applyPromptPatches(lastProposal.patches);
      console.log(`Applied ${result.applied} → backup ${result.backupPath}`);
      if (result.skipped.length) console.log("Skipped:", result.skipped);
      applyReady = false;
      continue;
    }
    if (line === "/save") {
      if (lastProposal) {
        writeFileSync(
          join(outDir, "latest-proposal.json"),
          JSON.stringify(lastProposal, null, 2),
        );
        console.log(`Saved ${outDir}/latest-proposal.json`);
      }
      continue;
    }
    await turn(line);
  }
  rl.close();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
