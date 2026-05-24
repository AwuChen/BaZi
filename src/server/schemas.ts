import { z } from "zod";
import { BirthInputSchema } from "../types/birth-input.js";
import { SurveyInputSchema } from "../types/survey-input.js";

export const TargetAgeSpecSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("years_ahead"), years: z.number().int().min(1).max(80) }),
  z.object({ mode: z.literal("absolute"), age: z.number().int().min(1).max(120) }),
]);

export const ChartRequestSchema = z.object({
  birthInput: BirthInputSchema,
  targetAgeSpec: TargetAgeSpecSchema.optional(),
});

export const ChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1),
});

export const PersonaVariantIdSchema = z.enum([
  "aligned",
  "misaligned",
  "career_peak",
  "career_struggle",
  "wealth_abundant",
  "wealth_scarce",
  "relationship_harmony",
  "relationship_isolation",
  "inner_wisdom",
  "inner_restlessness",
  "health_vital",
  "health_depleted",
]);

export const ChatRequestSchema = z.object({
  birthInput: BirthInputSchema,
  variantId: PersonaVariantIdSchema,
  targetAgeSpec: TargetAgeSpecSchema.optional(),
  provider: z.enum(["openai", "anthropic"]).optional(),
  model: z.string().optional(),
  messages: z.array(ChatMessageSchema),
  maxTokens: z.number().int().min(64).max(4096).optional(),
});

export const ReportRequestSchema = z.object({
  birthInput: BirthInputSchema,
  reportType: z.enum(["manifest"]).optional(),
  survey: SurveyInputSchema.optional(),
  provider: z.enum(["openai", "anthropic"]).optional(),
  model: z.string().optional(),
});

export type ChartRequest = z.infer<typeof ChartRequestSchema>;
export type ChatRequest = z.infer<typeof ChatRequestSchema>;
export type ReportRequest = z.infer<typeof ReportRequestSchema>;
