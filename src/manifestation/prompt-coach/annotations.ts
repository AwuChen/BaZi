import type { ExpertAnnotation } from "./types.js";
import {
  MANIFESTATION_SECTIONS,
  SECTION_TITLES,
  type ManifestationSectionId,
} from "../sections.js";

const INLINE_EXPERT = /\[EXPERT:\s*([^\]]+)\]/gi;
const HTML_EXPERT = /<!--\s*EXPERT:\s*([\s\S]*?)-->/gi;

function sectionIdFromHeading(line: string): ManifestationSectionId | undefined {
  for (const id of MANIFESTATION_SECTIONS) {
    if (line.includes(SECTION_TITLES[id])) return id;
  }
  return undefined;
}

/** Parse inline expert notes from report markdown. */
export function parseExpertAnnotations(markdown: string): ExpertAnnotation[] {
  const lines = markdown.split("\n");
  const annotations: ExpertAnnotation[] = [];
  let currentSection: ManifestationSectionId | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith("### ")) {
      currentSection = sectionIdFromHeading(line);
    }

    for (const match of line.matchAll(INLINE_EXPERT)) {
      annotations.push({
        sectionId: currentSection,
        sectionTitle: currentSection ? SECTION_TITLES[currentSection] : undefined,
        line: i + 1,
        comment: match[1]!.trim(),
        raw: match[0],
      });
    }
    for (const match of line.matchAll(HTML_EXPERT)) {
      annotations.push({
        sectionId: currentSection,
        sectionTitle: currentSection ? SECTION_TITLES[currentSection] : undefined,
        line: i + 1,
        comment: match[1]!.trim(),
        raw: match[0],
      });
    }
  }

  return annotations;
}

export function formatAnnotationsForCoach(
  annotations: ExpertAnnotation[],
): string {
  if (annotations.length === 0) {
    return "_(No [EXPERT: ...] annotations found in report — expert can comment in chat.)_";
  }

  return annotations
    .map((a) => {
      const loc = a.sectionTitle
        ? `${a.sectionTitle}${a.line ? ` L${a.line}` : ""}`
        : a.line
          ? `L${a.line}`
          : "global";
      return `- **${loc}:** ${a.comment}`;
    })
    .join("\n");
}
