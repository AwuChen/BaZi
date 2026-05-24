/**
 * Manifest report sections — fixed titles for AI output and gold comparison.
 * v3.2: Intro + 9 categories (A–I), tri-system (八字 + 西方 + 吠陀).
 */

export const MANIFEST_REPORT_SECTIONS = [
  "peak_era",
  "personality",
  "temperament",
  "home_city",
  "wealth",
  "career",
  "partner",
  "spirit",
  "misunderstood",
  "ideal_day",
] as const;

export type ManifestSectionId = (typeof MANIFEST_REPORT_SECTIONS)[number];

export const MANIFEST_SECTION_TITLES: Record<ManifestSectionId, string> = {
  peak_era: "全盛时期",
  personality: "性格与心态",
  temperament: "气质与样貌",
  home_city: "房屋与城市",
  wealth: "钱途与丰盛",
  career: "天命事业",
  partner: "伴侣与家庭",
  spirit: "精神与享受",
  misunderstood: "被误读的地方",
  ideal_day: "日常一天",
};

/** Markdown ### headers the model must return (for parsing). */
export const MANIFEST_SECTION_HEADERS: Record<ManifestSectionId, string> = {
  peak_era: "### 全盛时期",
  personality: "### 性格与心态",
  temperament: "### 气质与样貌",
  home_city: "### 房屋与城市",
  wealth: "### 钱途与丰盛",
  career: "### 天命事业",
  partner: "### 伴侣与家庭",
  spirit: "### 精神与享受",
  misunderstood: "### 被误读的地方",
  ideal_day: "### 日常一天",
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
    label: "Manifestation report (v3.2 · tri-system)",
    promptFile: "manifest.md",
    sections: MANIFEST_REPORT_SECTIONS,
    sectionTitles: MANIFEST_SECTION_TITLES,
    sectionHeaders: MANIFEST_SECTION_HEADERS,
  },
} as const;

export type ReportTypeId = keyof typeof REPORT_TYPES;
