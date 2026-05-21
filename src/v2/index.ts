/**
 * FutureYou v2 — manifestation report product layer.
 * v1 BaZi engine remains under src/bazi; v2 adds report-first UX and types.
 */

export type {
  AffirmationBlock,
  CareerManifest,
  DisadvantageFlip,
  FutureHomeManifest,
  LifePeakChart,
  ManifestIntent,
  ManifestKeywords,
  ManifestReport,
  ManifestSurveyInput,
  PartnerManifest,
  PotentialScore,
  PresetChatQuestion,
  ShareCard,
} from "./types/manifest-report.js";

export { PRESET_CHAT_QUESTIONS } from "./types/manifest-report.js";
export { buildManifestReportSkeleton } from "./report-builder.js";
