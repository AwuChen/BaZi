import type {
  Branch,
  Element,
  FourPillars,
  MajorLuckPeriod,
  Stem,
  TenRelation,
} from "@4n6h4x0r/stem-branch";

export type PillarPosition = "year" | "month" | "day" | "hour";

export interface PillarReading {
  position: PillarPosition;
  stem: Stem;
  branch: Branch;
  stemBranch: string;
  stemElement: Element;
  branchElement: Element;
  stemTenGod: TenRelation | "日主";
  hiddenStems: Array<{
    stem: Stem;
    proportion: number;
    element: Element;
    tenGod: TenRelation;
  }>;
  lifeStage: string;
  nayin: string;
}

export type DayMasterStrength = "strong" | "weak" | "balanced";

export interface ElementScore {
  element: Element;
  score: number;
  percentage: number;
  sources: string[];
}

export interface UsefulGodAnalysis {
  dayMaster: Stem;
  dayMasterElement: Element;
  strength: DayMasterStrength;
  strengthReasons: string[];
  usefulGod: Element;
  usefulGodReason: string;
  tabooGod: Element;
  tabooGodReason: string;
  favorableTenGods: TenRelation[];
  unfavorableTenGods: TenRelation[];
}

export interface LuckPeriodReading {
  pillar: MajorLuckPeriod["pillar"];
  startAge: number;
  endAge: number;
  stemTenGod: TenRelation;
  branchTenGod: TenRelation;
  favorability: "favorable" | "neutral" | "unfavorable";
  themes: string[];
  clashes: string[];
  harmonies: string[];
}

export interface AlmanacStarReading {
  name: string;
  english: string;
  auspicious: boolean;
  category: string;
  positions: PillarPosition[];
}

import type { LocationAnalysis } from "./location.js";

export interface BaZiChart {
  meta: {
    birthLocal: string;
    birthUtc: string;
    trueSolarTime: string;
    birthPlace: string;
    timezone: string;
    longitude: number;
    latitude: number;
    gender: "male" | "female";
    currentAge: number;
    targetAge: number;
    targetYear: number;
  };
  pillars: FourPillars;
  pillarReadings: PillarReading[];
  dayMasterAnalysis: UsefulGodAnalysis;
  elementBalance: ElementScore[];
  luckCycles: {
    direction: "forward" | "backward";
    startAge: number;
    periods: LuckPeriodReading[];
    targetPeriod: LuckPeriodReading;
  };
  almanacStars: AlmanacStarReading[];
  locationAnalysis: LocationAnalysis;
  chartSummary: string;
}
