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
export const PromptPatchSchema = z.object({
  id: z.string(),
  action: z.enum(["insert_after", "insert_before", "replace_block", "append_end"]),
  anchor: z.string(),
  content: z.string(),
  rationale: z.string(),
  relatedSection: z
    .enum([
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
    ])
    .optional(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const PromptCoachPatchProposalSchema = z.object({
  summary: z.string(),
  patches: z.array(PromptPatchSchema),
  followUpQuestions: z.array(z.string()).optional(),
});

export const PromptCoachChatRequestSchema = z.object({
  reportMarkdown: z.string().min(1),
  messages: z.array(ChatMessageSchema).min(1),
  provider: z.enum(["openai", "anthropic"]).optional(),
  model: z.string().optional(),
  maxTokens: z.number().int().min(64).max(8192).optional(),
});

export const PromptCoachApplyRequestSchema = z.object({
  patches: z.array(PromptPatchSchema).min(1),
});

export type PromptCoachChatRequest = z.infer<typeof PromptCoachChatRequestSchema>;
export type PromptCoachApplyRequest = z.infer<typeof PromptCoachApplyRequestSchema>;
