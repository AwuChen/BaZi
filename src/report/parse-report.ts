import {
  MANIFEST_REPORT_SECTIONS,
  MANIFEST_SECTION_HEADERS,
  MANIFEST_SECTION_TITLES,
  type ManifestSectionId,
  type ManifestSections,
  emptyManifestSections,
} from "./sections.js";

function normalizeHeader(line: string): string {
  return line
   .trim()
    .replace(/^#+\s*/, "")
    .replace(/^[A-Ia-i][.．、]\s*/, "")
    .replace(/^\d+[.．、]\s*/, "")
    .toLowerCase();
}

function buildHeaderMap(): Map<string, ManifestSectionId> {
  const map = new Map<string, ManifestSectionId>();

  for (const id of MANIFEST_REPORT_SECTIONS) {
    const zh = MANIFEST_SECTION_HEADERS[id].replace(/^#+\s*/, "");
    map.set(normalizeHeader(zh), id);
    map.set(normalizeHeader(MANIFEST_SECTION_TITLES[id]), id);
  }

  // Legacy / English aliases (older prompts or model drift)
  const aliases: Record<string, ManifestSectionId> = {
    "peak hook": "peak_era",
    "peak era": "peak_era",
    "personality & mindset": "personality",
    "personality and mindset": "personality",
    "temperament & appearance": "temperament",
    "home & city": "home_city",
    "wealth & abundance": "wealth",
    "destiny career": "career",
    "partner & family": "partner",
    "spirit & pleasure": "spirit",
    "misunderstood": "misunderstood",
    "ideal day": "ideal_day",
  };
  for (const [label, id] of Object.entries(aliases)) {
    map.set(label, id);
  }

  return map;
}

const HEADER_TO_ID = buildHeaderMap();

const SECTION_HEADER_RE = /^#{1,3}\s+/;

export function parseManifestReport(markdown: string): ManifestSections {
  const sections = emptyManifestSections();
  const lines = markdown.split("\n");
  let current: ManifestSectionId | undefined;
  const buffers = new Map<ManifestSectionId, string[]>();

  for (const line of lines) {
    if (SECTION_HEADER_RE.test(line)) {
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
