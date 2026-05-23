import {
  MANIFEST_REPORT_SECTIONS,
  MANIFEST_SECTION_HEADERS,
  type ManifestSectionId,
  type ManifestSections,
  emptyManifestSections,
} from "./sections.js";

function normalizeHeader(line: string): string {
  return line.trim().replace(/^#+\s*/, "").toLowerCase();
}

const HEADER_TO_ID = new Map<string, ManifestSectionId>(
  MANIFEST_REPORT_SECTIONS.map((id) => [
    normalizeHeader(MANIFEST_SECTION_HEADERS[id].replace(/^#+\s*/, "")),
    id,
  ]),
);

export function parseManifestReport(markdown: string): ManifestSections {
  const sections = emptyManifestSections();
  const lines = markdown.split("\n");
  let current: ManifestSectionId | undefined;
  const buffers = new Map<ManifestSectionId, string[]>();

  for (const line of lines) {
    if (line.startsWith("### ")) {
      const id = HEADER_TO_ID.get(normalizeHeader(line));
      if (id) {
        current = id;
        if (!buffers.has(id)) buffers.set(id, []);
        continue;
      }
    }
    if (current) {
      buffers.get(current)!.push(line);
    }
  }

  for (const id of MANIFEST_REPORT_SECTIONS) {
    sections[id] = (buffers.get(id) ?? []).join("\n").trim();
  }

  return sections;
}

export function renderManifestReport(sections: ManifestSections): string {
  return MANIFEST_REPORT_SECTIONS.map((id) => {
    return `${MANIFEST_SECTION_HEADERS[id]}\n${sections[id].trim()}`;
  }).join("\n\n");
}

export function missingSections(sections: ManifestSections): ManifestSectionId[] {
  return MANIFEST_REPORT_SECTIONS.filter((id) => !sections[id].trim());
}
