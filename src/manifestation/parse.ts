import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MANIFESTATION_SECTIONS,
  SECTION_HEADINGS,
  type ManifestationSectionId,
} from "./sections.js";

const PROMPTS_DIR = join(dirname(fileURLToPath(import.meta.url)), "prompts");

export function loadManifestationPrompt(): string {
  return readFileSync(join(PROMPTS_DIR, "system.md"), "utf8");
}

export function parseManifestationReport(
  markdown: string,
): Record<ManifestationSectionId, string> {
  const sections = Object.fromEntries(
    MANIFESTATION_SECTIONS.map((id) => [id, ""]),
  ) as Record<ManifestationSectionId, string>;

  const headingToId = new Map<string, ManifestationSectionId>();
  for (const id of MANIFESTATION_SECTIONS) {
    headingToId.set(SECTION_HEADINGS[id], id);
    headingToId.set(SECTION_HEADINGS[id].replace(/^### /, "## "), id);
  }

  const lines = markdown.split("\n");
  let currentId: ManifestationSectionId | null = null;
  const buffers = new Map<ManifestationSectionId, string[]>();

  for (const line of lines) {
    const trimmed = line.trim();
    let matched: ManifestationSectionId | undefined;

    for (const [heading, id] of headingToId) {
      if (trimmed === heading || trimmed.startsWith(heading)) {
        matched = id;
        break;
      }
    }

    if (!matched) {
      for (const id of MANIFESTATION_SECTIONS) {
        const title = SECTION_HEADINGS[id].replace(/^### /, "");
        if (trimmed.includes(title)) {
          matched = id;
          break;
        }
      }
    }

    if (matched) {
      currentId = matched;
      if (!buffers.has(currentId)) buffers.set(currentId, []);
      continue;
    }

    if (currentId) {
      buffers.get(currentId)!.push(line);
    }
  }

  for (const id of MANIFESTATION_SECTIONS) {
    sections[id] = (buffers.get(id) ?? []).join("\n").trim();
  }

  return sections;
}

export function sectionsToMarkdown(
  sections: Record<ManifestationSectionId, string>,
): string {
  return MANIFESTATION_SECTIONS.map((id) => {
    const body = sections[id]?.trim();
    if (!body) return SECTION_HEADINGS[id];
    return `${SECTION_HEADINGS[id]}\n\n${body}`;
  }).join("\n\n");
}
