import type { LLMProvider, LLMCompletionResult } from "./types.js";
import { LLMProviderError } from "./types.js";

export class AnthropicProvider implements LLMProvider {
  readonly id = "anthropic" as const;

  constructor(private readonly apiKey: string | undefined) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async complete(
    request: Omit<import("./types.js").LLMCompletionRequest, "provider">,
  ): Promise<LLMCompletionResult> {
    if (!this.apiKey) {
      throw new LLMProviderError("ANTHROPIC_API_KEY is not set", "anthropic");
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: request.model,
        max_tokens: request.maxTokens ?? 1024,
        system: request.chat.system,
        messages: request.chat.messages,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new LLMProviderError(
        `Anthropic API error: ${body}`,
        "anthropic",
        response.status,
      );
    }

    const data = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };

    const content = data.content
      ?.filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("")
      .trim();

    if (!content) {
      throw new LLMProviderError("Anthropic returned an empty response", "anthropic");
    }

    return {
      provider: "anthropic",
      model: request.model,
      content,
      usage: {
        inputTokens: data.usage?.input_tokens,
        outputTokens: data.usage?.output_tokens,
      },
    };
  }
}
