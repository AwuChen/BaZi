import type { LLMProvider, LLMCompletionResult } from "./types.js";
import { LLMProviderError } from "./types.js";

export class OpenAIProvider implements LLMProvider {
  readonly id = "openai" as const;

  constructor(private readonly apiKey: string | undefined) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async complete(
    request: Omit<import("./types.js").LLMCompletionRequest, "provider">,
  ): Promise<LLMCompletionResult> {
    if (!this.apiKey) {
      throw new LLMProviderError("OPENAI_API_KEY is not set", "openai");
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: request.model,
        max_tokens: request.maxTokens ?? 1024,
        messages: [
          { role: "system", content: request.chat.system },
          ...request.chat.messages,
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new LLMProviderError(
        `OpenAI API error: ${body}`,
        "openai",
        response.status,
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new LLMProviderError("OpenAI returned an empty response", "openai");
    }

    return {
      provider: "openai",
      model: request.model,
      content,
      usage: {
        inputTokens: data.usage?.prompt_tokens,
        outputTokens: data.usage?.completion_tokens,
      },
    };
  }
}
