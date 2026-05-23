/**
 * Manifest report sections — fixed titles for AI output and gold comparison.
 * Add new report types in prompts/ with their own section list when needed.
 */

export const MANIFEST_REPORT_SECTIONS = [
  "peak_hook",
  "potential_score",
  "future_home",
  "keywords",
  "partner_sketch",
  "career_lifestyle",
  "affirmation",
  "disadvantage_flip",
  "narrative",
  "share_line",
] as const;

export type ManifestSectionId = (typeof MANIFEST_REPORT_SECTIONS)[number];

export const MANIFEST_SECTION_TITLES: Record<ManifestSectionId, string> = {
  peak_hook: "Peak hook",
  potential_score: "Potential score",
  future_home: "Future home",
  keywords: "Keywords",
  partner_sketch: "Partner sketch",
  career_lifestyle: "Career / lifestyle",
  affirmation: "Affirmation",
  disadvantage_flip: "Disadvantage → flip",
  narrative: "Narrative",
  share_line: "Share line",
};

/** Markdown ### headers the model must return (for parsing). */
export const MANIFEST_SECTION_HEADERS: Record<ManifestSectionId, string> = {
  peak_hook: "### Peak hook",
  potential_score: "### Potential score",
  future_home: "### Future home",
  keywords: "### Keywords",
  partner_sketch: "### Partner sketch",
  career_lifestyle: "### Career / lifestyle",
  affirmation: "### Affirmation",
  disadvantage_flip: "### Disadvantage → flip",
  narrative: "### Narrative",
  share_line: "### Share line",
};

export type ManifestSections = Record<ManifestSectionId, string>;

export function emptyManifestSections(): ManifestSections {
  return Object.fromEntries(
    MANIFEST_REPORT_SECTIONS.map((id) => [id, ""]),
  ) as ManifestSections;
}

/** Supported report types — each maps to one system prompt file. */
export const REPORT_TYPES = {
  manifest: {
    id: "manifest",
    label: "Manifestation report",
    promptFile: "manifest.md",
    sections: MANIFEST_REPORT_SECTIONS,
    sectionTitles: MANIFEST_SECTION_TITLES,
    sectionHeaders: MANIFEST_SECTION_HEADERS,
  },
} as const;

export type ReportTypeId = keyof typeof REPORT_TYPES;
