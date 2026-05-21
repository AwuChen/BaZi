import { generateBaZiChart } from "../bazi/chart-builder.js";
import type { BirthInput } from "../types/birth-input.js";
import type {
  LifePeakChart,
  ManifestReport,
  ManifestSurveyInput,
  PotentialScore,
} from "./types/manifest-report.js";

/**
 * Derive peak age from target-period luck — placeholder until full 大运 K-line mapping.
 * v2 uses chart peak rather than fixed +40 years.
 */
function derivePeakAge(currentAge: number, targetAge: number): number {
  // TODO: map 大运 cycles to intensity curve for LifePeakChart
  const peak = Math.min(targetAge, currentAge + Math.max(5, Math.round((targetAge - currentAge) * 0.6)));
  return peak > currentAge ? peak : currentAge + 7;
}

function buildPotentialScore(
  currentAge: number,
  peakAge: number,
): PotentialScore {
  const yearsToPeak = Math.max(0, peakAge - currentAge);
  const progress = peakAge <= currentAge ? 100 : Math.min(85, Math.round((currentAge / peakAge) * 72));
  return {
    currentAge,
    percentAchieved: progress,
    peakAge,
    yearsToPeak,
    summary:
      yearsToPeak > 0
        ? `You've unlocked about ${progress}% of your chart's peak potential — full bloom around age ${peakAge}.`
        : `You're in or approaching your peak window around age ${peakAge}.`,
  };
}

function buildLifePeakChart(currentAge: number, peakAge: number): LifePeakChart {
  const start = Math.max(18, currentAge - 5);
  const end = peakAge + 10;
  const points: LifePeakChart["points"] = [];
  for (let age = start; age <= end; age += 2) {
    const dist = Math.abs(age - peakAge);
    const intensity = Math.max(20, 100 - dist * 8);
    points.push({
      age,
      intensity,
      label: age === peakAge ? "peak" : undefined,
    });
  }
  return {
    peakAge,
    currentAge,
    points,
    headline: `Your life chart peaks around ${peakAge}`,
  };
}

/** Build v2 manifest report skeleton from survey + BaZi chart (narrative/images TBD). */
export function buildManifestReportSkeleton(
  survey: ManifestSurveyInput,
): { report: Partial<ManifestReport>; birthInput: BirthInput } {
  const birthInput: BirthInput = {
    birthDate: survey.birthDate,
    birthTime: survey.birthTime,
    timezone: survey.timezone,
    longitude: survey.longitude,
    latitude: survey.latitude,
    gender: survey.gender,
    name: survey.name,
    hometown: survey.hometown
      ? { nameEn: survey.hometown, name: survey.hometown }
      : undefined,
  };

  const chart = generateBaZiChart(birthInput, { mode: "years_ahead", years: 0 });
  const currentAge = chart.meta.currentAge;
  const peakAge = derivePeakAge(currentAge, chart.meta.targetAge);
  const potential = buildPotentialScore(currentAge, peakAge);
  const lifePeak = buildLifePeakChart(currentAge, peakAge);
  const loc = chart.locationAnalysis.primaryCity;

  const report: Partial<ManifestReport> = {
    id: crypto.randomUUID(),
    locale: "en",
    generatedAt: new Date().toISOString(),
    tier: "base",
    potential,
    lifePeak,
    keywords: {
      tags: ["late bloomer", loc.regionLabel.toLowerCase(), "manifestor"],
      headline: "Your future in three words",
    },
    home: {
      city: loc.nameEn,
      region: loc.regionLabel,
      dwellingType: "house",
      details: ["Garden", "Natural light", "Room for memories on the walls"],
      includesUser: Boolean(survey.photoUrl),
      imagePrompt: `Person in their future home in ${loc.nameEn}, warm cinematic light, shareable social media aesthetic`,
    },
    career: {
      workStyle: "Flexible, self-directed",
      incomeModel: "Skills and timing over fixed salary",
      highlights: [],
      summary: "TODO: LLM narrative from chart + survey intents",
    },
    affirmation: {
      headline: "This phase is not permanent",
      body: "Rest and reflection now can be part of the path — not a detour from it.",
      timingNote: potential.yearsToPeak > 0 ? `Momentum builds toward age ${peakAge}.` : undefined,
    },
    disadvantageFlip: {
      pattern: "TODO from chart taboo god",
      risk: "Under stress, old patterns may resurface.",
      flip: "That same trait becomes fuel when aimed at creative or public work.",
    },
    narrative: "TODO: story-driven report copy",
    share: {
      title: `Peak life at ${peakAge}`,
      subtitle: `${potential.percentAchieved}% potential unlocked today`,
      ogDescription: `See your manifestation report — home, peak year, and future self.`,
    },
  };

  return { report, birthInput };
}
