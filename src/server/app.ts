import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "@hono/node-server/serve-static";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { generateBaZiChart } from "../bazi/chart-builder.js";
import { buildFutureSelfBundle } from "../personas/variants.js";
import { prepareFutureSelfChat } from "../personas/prompts.js";
import { createChatSession } from "../llm/session.js";
import { getPromptStats } from "../llm/assemble.js";
import { getProviderRegistry } from "../llm/providers/index.js";
import { LLMProviderError } from "../llm/providers/types.js";
import {
  ChartRequestSchema,
  ChatRequestSchema,
  ReportRequestSchema,
  PromptCoachChatRequestSchema,
  PromptCoachApplyRequestSchema,
} from "./schemas.js";
import type { PersonaVariantId } from "../types/persona.js";
import { DEFAULT_TARGET_AGE } from "../types/birth-input.js";
import { searchCities } from "@4n6h4x0r/stem-branch";
import { generateManifestationReport } from "../manifestation/generate.js";
import {
  MANIFESTATION_SECTIONS,
  SECTION_TITLES,
} from "../manifestation/sections.js";
import { generateManifestReport } from "../report/generate-report.js";
import { MANIFEST_SECTION_TITLES, REPORT_TYPES } from "../report/sections.js";
import {
  chatWithPromptCoach,
  applyPromptPatches,
  loadSystemPrompt,
  parseExpertAnnotations,
} from "../manifestation/prompt-coach/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "../../public");

export function createApp() {
  const app = new Hono();

  app.use("/api/*", cors());

  app.get("/api/health", (c) =>
    c.json({ ok: true, service: "futureyou-bazi" }),
  );

  app.get("/api/providers", (c) => {
    const registry = getProviderRegistry();
    const defaults = registry.resolveDefaults();
    return c.json({
      providers: registry.listProviders(),
      defaults,
    });
  });

  app.get("/api/cities", (c) => {
    const query = c.req.query("q") ?? "";
    const cities = searchCities(query).slice(0, 20).map((city) => ({
      name: city.name,
      nameEn: city.nameEn,
      region: city.region,
      longitude: city.longitude,
      latitude: city.latitude,
      timezoneId: city.timezoneId,
    }));
    return c.json({ cities });
  });

  app.get("/api/report-types", (c) => {
    return c.json({
      types: [
        {
          id: "manifestation",
          label: "Manifestation Report — 全盛时期 · 8 Categories",
          promptFile: "src/manifestation/prompts/system.md",
          sections: MANIFESTATION_SECTIONS.map((id) => ({
            id,
            title: SECTION_TITLES[id],
          })),
        },
        ...Object.values(REPORT_TYPES).map((t) => ({
          id: t.id,
          label: t.label,
          promptFile: t.promptFile,
          sections: t.sections.map((id) => ({
            id,
            title: MANIFEST_SECTION_TITLES[id],
          })),
        })),
      ],
    });
  });

  app.post("/api/report", async (c) => {
    try {
      const body = ReportRequestSchema.parse(await c.req.json());
      if (body.reportType === "manifest" || body.reportType === undefined) {
        const report = await generateManifestationReport(body.birthInput, {
          survey: body.survey,
          provider: body.provider,
          model: body.model,
        });
        return c.json({ report });
      }
      const report = await generateManifestReport(body.birthInput, {
        reportType: body.reportType,
        survey: body.survey,
        provider: body.provider,
        model: body.model,
      });
      return c.json({ report });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json({ error: error.issues[0]?.message ?? "Invalid request" }, 400);
      }
      if (error instanceof LLMProviderError) {
        return c.json({ error: error.message }, 502);
      }
      throw error;
    }
  });

  app.get("/api/prompt-coach/system", (c) => {
    return c.json({ systemMarkdown: loadSystemPrompt() });
  });

  app.post("/api/prompt-coach/chat", async (c) => {
    try {
      const body = PromptCoachChatRequestSchema.parse(await c.req.json());
      const result = await chatWithPromptCoach(
        body.messages,
        { reportMarkdown: body.reportMarkdown },
        {
          provider: body.provider,
          model: body.model,
          maxTokens: body.maxTokens,
        },
      );
      const annotations = parseExpertAnnotations(body.reportMarkdown);
      return c.json({
        ...result,
        annotationCount: annotations.length,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json({ error: error.issues[0]?.message ?? "Invalid request" }, 400);
      }
      if (error instanceof LLMProviderError) {
        return c.json({ error: error.message }, 502);
      }
      throw error;
    }
  });

  app.post("/api/prompt-coach/apply", async (c) => {
    try {
      const body = PromptCoachApplyRequestSchema.parse(await c.req.json());
      const result = applyPromptPatches(body.patches);
      return c.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json({ error: error.issues[0]?.message ?? "Invalid request" }, 400);
      }
      throw error;
    }
  });

  app.post("/api/chart", async (c) => {
    try {
      const body = ChartRequestSchema.parse(await c.req.json());
    const targetAgeSpec = body.targetAgeSpec ?? DEFAULT_TARGET_AGE;
    const chart = generateBaZiChart(body.birthInput, targetAgeSpec);
    const bundle = buildFutureSelfBundle(chart);
    const prompt = prepareFutureSelfChat(
      body.birthInput,
      "aligned",
      targetAgeSpec,
    );

    return c.json({
      chart: {
        meta: chart.meta,
        dayMasterAnalysis: chart.dayMasterAnalysis,
        elementBalance: chart.elementBalance,
        luckCycles: {
          direction: chart.luckCycles.direction,
          startAge: chart.luckCycles.startAge,
          targetPeriod: chart.luckCycles.targetPeriod,
          periods: chart.luckCycles.periods,
        },
        pillarReadings: chart.pillarReadings,
        almanacStars: chart.almanacStars,
        locationAnalysis: chart.locationAnalysis,
        chartSummary: chart.chartSummary,
      },
      variants: bundle.variants.map((variant) => ({
        id: variant.id,
        path: variant.path,
        label: variant.label,
        labelChinese: variant.labelChinese,
        description: variant.description,
      })),
      primaryVariants: {
        best: bundle.primaryVariants.best.id,
        worst: bundle.primaryVariants.worst.id,
      },
      promptStats: getPromptStats(prompt),
    });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json({ error: error.issues[0]?.message ?? "Invalid request" }, 400);
      }
      throw error;
    }
  });

  app.post("/api/chat", async (c) => {
    try {
      const body = ChatRequestSchema.parse(await c.req.json());
      const targetAgeSpec = body.targetAgeSpec ?? DEFAULT_TARGET_AGE;
      const registry = getProviderRegistry();
      const { provider, model } = registry.resolveDefaults(body.provider);
      const resolvedModel = body.model ?? model;

      const prompt = prepareFutureSelfChat(
        body.birthInput,
        body.variantId as PersonaVariantId,
        targetAgeSpec,
      );

      const session = createChatSession(prompt);
      for (const message of body.messages) {
        if (message.role === "user") {
          session.appendUserMessage(message.content);
        } else {
          session.appendAssistantMessage(message.content);
        }
      }

      const result = await registry.complete({
        provider: body.provider ?? provider,
        model: resolvedModel,
        chat: session.toLLMRequest(),
        maxTokens: body.maxTokens,
      });

      return c.json({
        reply: result.content,
        provider: result.provider,
        model: result.model,
        usage: result.usage,
        metadata: session.getMetadata(),
        promptStats: getPromptStats(prompt),
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json({ error: error.issues[0]?.message ?? "Invalid request" }, 400);
      }
      if (error instanceof LLMProviderError) {
        return c.json({ error: error.message, provider: error.provider }, 502);
      }
      throw error;
    }
  });

  app.get("/", (c) => {
    const html = readFileSync(join(publicDir, "index.html"), "utf8");
    return c.html(html);
  });

  app.get("/report", (c) => {
    const html = readFileSync(join(publicDir, "report/index.html"), "utf8");
    return c.html(html);
  });

  app.use("/app.js", serveStatic({ root: publicDir }));
  app.use("/styles.css", serveStatic({ root: publicDir }));
  app.use("/report/*", serveStatic({ root: publicDir }));
  app.use("/v2/*", serveStatic({ root: publicDir }));

  return app;
}
