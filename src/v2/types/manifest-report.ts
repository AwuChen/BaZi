/**
 * v2 manifestation report types — report-first product model.
 * Chart engine (BaZi) feeds these structures; user sees narrative + visuals, not raw pillars.
 */

/** Life potential score derived from chart + current age */
export interface PotentialScore {
  currentAge: number;
  /** 0–100 */
  percentAchieved: number;
  peakAge: number;
  yearsToPeak: number;
  summary: string;
}

/** K-line inspired peak marker — shareable chart slice */
export interface LifePeakChart {
  peakAge: number;
  currentAge: number;
  /** Ages mapped to relative fortune/luck intensity for mini chart */
  points: Array<{ age: number; intensity: number; label?: string }>;
  headline: string;
}

export interface FutureHomeManifest {
  city: string;
  region: string;
  dwellingType: "apartment" | "condo" | "house" | "mansion" | "farm" | "other";
  details: string[];
  /** Image gen prompt or CDN URL */
  imageUrl?: string;
  imagePrompt?: string;
  /** User appears in scene */
  includesUser: boolean;
}

export interface PartnerManifest {
  elementOrType?: string;
  traits: string[];
  meetContext?: string;
  summary: string;
}

export interface CareerManifest {
  workStyle: string;
  incomeModel: string;
  highlights: string[];
  summary: string;
}

export interface AffirmationBlock {
  headline: string;
  body: string;
  /** e.g. "Your luck window opens around age 34" */
  timingNote?: string;
}

export interface DisadvantageFlip {
  pattern: string;
  risk: string;
  flip: string;
}

/** 3–5 screenshot-friendly tags */
export interface ManifestKeywords {
  tags: string[];
  headline: string;
}

export interface ShareCard {
  title: string;
  subtitle: string;
  /** Safe to show publicly — no private birth data */
  previewImageUrl?: string;
  ogDescription: string;
}

/** Full paid report deliverable */
export interface ManifestReport {
  id: string;
  locale: "en" | "zh-TW" | "zh-CN";
  generatedAt: string;

  potential: PotentialScore;
  lifePeak: LifePeakChart;
  keywords: ManifestKeywords;

  home: FutureHomeManifest;
  partner?: PartnerManifest;
  career: CareerManifest;

  affirmation: AffirmationBlock;
  disadvantageFlip: DisadvantageFlip;

  /** Peak-age portrait when user uploaded photo */
  peakSelfPortraitUrl?: string;

  /** Long-form narrative — story, not bullet dump */
  narrative: string;

  share: ShareCard;

  /** Unlock tier that produced this report */
  tier: "base" | "full";
}

/** Survey input — extends birth data with manifestation intents */
export interface ManifestSurveyInput {
  name?: string;
  birthDate: string;
  birthTime: string;
  timezone: string;
  longitude: number;
  latitude?: number;
  gender: "male" | "female";
  hometown?: string;
  photoUrl?: string;

  /** Hooks for tone + reassurance */
  currentMood?: "curious" | "anxious" | "unsatisfied" | "deciding" | "bored";
  pendingDecision?: string;

  intents: ManifestIntent[];
  freeText?: string;
}

export type ManifestIntent =
  | "dream_home"
  | "ideal_partner"
  | "career_peak"
  | "wealth"
  | "travel"
  | "community"
  | "retirement"
  | "creativity"
  | "health"
  | "family";

/** Preset chatbot question — no open-ended default */
export interface PresetChatQuestion {
  id: string;
  category: "compatibility" | "timing" | "relationship" | "career" | "affirmation" | "bad_luck";
  labelEn: string;
  labelZh: string;
  requiresReport: boolean;
}

export const PRESET_CHAT_QUESTIONS: PresetChatQuestion[] = [
  {
    id: "partner_fit",
    category: "compatibility",
    labelEn: "Is this person right for me?",
    labelZh: "這個人適合我嗎？",
    requiresReport: true,
  },
  {
    id: "business_partner",
    category: "compatibility",
    labelEn: "Business partner compatibility",
    labelZh: "事業合夥合不合？",
    requiresReport: true,
  },
  {
    id: "marriage_timing",
    category: "timing",
    labelEn: "When will I marry?",
    labelZh: "什麼時候結婚？",
    requiresReport: true,
  },
  {
    id: "peak_year",
    category: "timing",
    labelEn: "What happens in my peak year?",
    labelZh: "巔峰那年會怎樣？",
    requiresReport: true,
  },
  {
    id: "avoid_conflict",
    category: "relationship",
    labelEn: "How do I avoid conflict with my partner?",
    labelZh: "怎麼避免感情衝突？",
    requiresReport: true,
  },
  {
    id: "will_i_get_it",
    category: "affirmation",
    labelEn: "Will I get what I'm waiting for?",
    labelZh: "我等的會得到嗎？",
    requiresReport: false,
  },
  {
    id: "bad_luck_source",
    category: "bad_luck",
    labelEn: "Where does my bad luck come from?",
    labelZh: "霉運從哪來？",
    requiresReport: true,
  },
];
