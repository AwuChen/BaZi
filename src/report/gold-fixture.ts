import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { BirthInput } from "../types/birth-input.js";
import type { SurveyInput } from "../types/survey-input.js";
import { defaultSurvey } from "../types/survey-input.js";
import {
  emptyManifestSections,
  MANIFEST_REPORT_SECTIONS,
  type ManifestSections,
} from "./sections.js";

export interface GoldFixture {
  id: string;
  name: string;
  status?: string;
  input: {
    birthDate: string;
    birthTime: string;
    birthPlace: string;
    gender: "male" | "female";
    locale?: string;
    name?: string;
  };
  chartVerified?: Record<string, string | number>;
  survey?: SurveyInput;
  rejectExamples?: string[];
  goldVariations: Array<{
    id: string;
    label: string;
    preferred?: boolean;
    sections: ManifestSections;
  }>;
  scores?: Array<{
    section: string;
    score: number;
    note?: string;
  }>;
}

const FIXTURES_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs/gold-reports/fixtures",
);

export function fixturePath(id: string): string {
  return join(FIXTURES_DIR, `${id}.json`);
}

export function loadGoldFixture(id: string): GoldFixture {
  const path = fixturePath(id);
  if (!existsSync(path)) {
    throw new Error(`Gold fixture not found: ${id} (${path})`);
  }
  return JSON.parse(readFileSync(path, "utf8")) as GoldFixture;
}

export function listGoldFixtures(): string[] {
  if (!existsSync(FIXTURES_DIR)) return [];
  return readdirSync(FIXTURES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

export function fixtureToSurvey(fixture: GoldFixture): SurveyInput {
  return fixture.survey ?? defaultSurvey();
}

export function fixtureToBirthInput(fixture: GoldFixture): BirthInput {
  return {
    birthDate: fixture.input.birthDate,
    birthTime: fixture.input.birthTime,
    gender: fixture.input.gender,
    name: fixture.input.name,
    birthPlace: {
      nameEn: fixture.input.birthPlace,
      name: fixture.input.birthPlace,
    },
  };
}

export function getPreferredGold(fixture: GoldFixture): {
  variationId: string;
  label: string;
  sections: ManifestSections;
} {
  const preferred =
    fixture.goldVariations.find((v) => v.preferred) ??
    fixture.goldVariations[0];

  if (!preferred) {
    throw new Error(`Fixture ${fixture.id} has no gold variations`);
  }

  return {
    variationId: preferred.id,
    label: preferred.label,
    sections: preferred.sections,
  };
}

export function countFilledSections(sections: ManifestSections): number {
  return MANIFEST_REPORT_SECTIONS.filter((id) => sections[id].trim()).length;
}

export function validateGoldFixture(fixture: GoldFixture): string[] {
  const errors: string[] = [];
  if (!fixture.input.birthDate) errors.push("missing birthDate");
  for (const v of fixture.goldVariations) {
    for (const id of MANIFEST_REPORT_SECTIONS) {
      if (!(id in v.sections)) {
        errors.push(`variation ${v.id} missing section ${id}`);
      }
    }
  }
  return errors;
}

export { emptyManifestSections };
