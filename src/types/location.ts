export type ResidencyVerdict =
  | "stay_hometown"
  | "relocate_domestic"
  | "relocate_abroad"
  | "split_between";

export interface CityRef {
  name: string;
  nameEn: string;
  region: string;
  regionLabel: string;
  longitude?: number;
  latitude?: number;
}

export interface CityPrediction extends CityRef {
  reasoning: string[];
}

export interface LocationAnalysis {
  hometown: CityRef;
  verdict: ResidencyVerdict;
  verdictSummary: string;
  confidence: "high" | "medium" | "low";
  migrationScore: number;
  favoredDirections: string[];
  usefulGodGeography: string[];
  hourPillarDirection: string;
  targetLuckDirection: string;
  reasoning: string[];
  primaryCity: CityPrediction;
  alternateCities: CityPrediction[];
}
