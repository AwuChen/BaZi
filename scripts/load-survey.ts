import { readFileSync } from "node:fs";
import { ZodError } from "zod";
import {
  SurveyInputSchema,
  type SurveyInput,
} from "../src/types/survey-input.js";

export function loadSurveyFromPath(path: string): SurveyInput {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(
      `Invalid survey JSON (${path}): ${error instanceof Error ? error.message : error}`,
    );
  }

  try {
    return SurveyInputSchema.parse(raw);
  } catch (error) {
    if (error instanceof ZodError) {
      const detail = error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
      throw new Error(`Survey validation failed (${path}): ${detail}`);
    }
    throw error;
  }
}
