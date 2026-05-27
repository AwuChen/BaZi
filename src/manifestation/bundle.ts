import { defaultSurvey, type SurveyInput } from "../types/survey-input.js";
import type { BirthInput } from "../types/birth-input.js";
import { compileManifestationCharts } from "./charts/compile.js";
import { synthesizePeakEra } from "./peak/synthesize.js";
import {
  buildCategorySignals,
  buildChartContext,
} from "./signals/build.js";
import type {
  GenerateManifestationOptions,
  ManifestationBundle,
} from "./types.js";

export function buildManifestationBundle(
  birthInput: BirthInput,
  options: GenerateManifestationOptions = {},
  now: Date = new Date(),
): ManifestationBundle {
  const survey = options.survey ?? defaultSurvey();
  const charts = compileManifestationCharts(birthInput, now);
  const peak = synthesizePeakEra(
    birthInput,
    charts.bazi,
    charts.vedic,
    {
      snapshot: charts.baziSnapshot,
      western: charts.western,
      survey,
    },
    now,
  );
  const signals = buildCategorySignals(birthInput, charts, peak, survey);
  const chartContext = buildChartContext(
    birthInput,
    charts,
    peak,
    survey,
    signals,
  );

  const birthYear = Number(charts.bazi.meta.birthLocal.slice(0, 4));

  return {
    birthInput,
    survey,
    charts,
    peak,
    signals,
    chartContext,
    meta: {
      currentAge: charts.bazi.meta.currentAge,
      birthYear,
      name: birthInput.name,
      generatedAt: now.toISOString(),
    },
  };
}
