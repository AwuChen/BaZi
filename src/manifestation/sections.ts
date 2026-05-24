/** Manifestation Report — 8 categories + 序章 (peak era intro) */
export const MANIFESTATION_SECTIONS = [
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

export type ManifestationSectionId = (typeof MANIFESTATION_SECTIONS)[number];

export const SECTION_TITLES: Record<ManifestationSectionId, string> = {
  peak_era: "序章：你的全盛时期",
  personality: "A. 全盛时期，你的性格与心态",
  temperament: "B. 全盛时期，你的气质与样貌",
  home_city: "C. 全盛时期，你的房屋与城市",
  wealth: "D. 全盛时期，你的钱途与丰盛",
  career: "E. 全盛时期，你的天命事业",
  partner: "F. 你的伴侣与家庭",
  spirit: "G. 全盛时期，你的精神与享受",
  misunderstood: "H. 全盛时期，你被误读的地方",
  ideal_day: "I. 全盛时期，你的日常一天",
};

/** Markdown heading the LLM must use (### prefix) */
export const SECTION_HEADINGS: Record<ManifestationSectionId, string> = {
  peak_era: "### 序章：你的全盛时期",
  personality: "### A. 全盛时期，你的性格与心态",
  temperament: "### B. 全盛时期，你的气质与样貌",
  home_city: "### C. 全盛时期，你的房屋与城市",
  wealth: "### D. 全盛时期，你的钱途与丰盛",
  career: "### E. 全盛时期，你的天命事业",
  partner: "### F. 你的伴侣与家庭",
  spirit: "### G. 全盛时期，你的精神与享受",
  misunderstood: "### H. 全盛时期，你被误读的地方",
  ideal_day: "### I. 全盛时期，你的日常一天",
};
