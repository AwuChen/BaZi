import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { ApplyPatchesResult, PromptPatch } from "./types.js";
import { validatePatch } from "./parse-proposal.js";

const DEFAULT_SYSTEM = join(
  dirname(fileURLToPath(import.meta.url)),
  "../prompts/system.md",
);

function applyOnePatch(content: string, patch: PromptPatch): string | null {
  if (patch.action === "append_end") {
    return `${content.trimEnd()}\n\n${patch.content.trim()}\n`;
  }

  const idx = content.indexOf(patch.anchor);
  if (idx === -1) return null;

  switch (patch.action) {
    case "insert_after": {
      const end = idx + patch.anchor.length;
      return content.slice(0, end) + "\n\n" + patch.content.trim() + "\n" + content.slice(end);
    }
    case "insert_before": {
      return content.slice(0, idx) + patch.content.trim() + "\n\n" + content.slice(idx);
    }
    case "replace_block": {
      return content.replace(patch.anchor, patch.content.trim());
    }
    default:
      return null;
  }
}

export function applyPromptPatches(
  patches: PromptPatch[],
  systemPath: string = DEFAULT_SYSTEM,
): ApplyPatchesResult {
  const original = readFileSync(systemPath, "utf8");
  const backupPath = `${systemPath}.bak.${Date.now()}`;
  copyFileSync(systemPath, backupPath);

  let content = original;
  let applied = 0;
  const skipped: Array<{ id: string; reason: string }> = [];

  for (const patch of patches) {
    const validation = validatePatch(patch, content);
    if (!validation.valid) {
      skipped.push({ id: patch.id, reason: validation.reason ?? "invalid" });
      continue;
    }

    const next = applyOnePatch(content, patch);
    if (next === null) {
      skipped.push({ id: patch.id, reason: "anchor not found at apply time" });
      continue;
    }

    content = next;
    applied++;
  }

  if (applied > 0) {
    writeFileSync(systemPath, content, "utf8");
  }

  return { applied, backupPath, systemPath, skipped };
}

export function loadSystemPrompt(systemPath?: string): string {
  return readFileSync(systemPath ?? DEFAULT_SYSTEM, "utf8");
}
