import type { LLMChatRequest } from "../types.js";

export type LLMProviderId = "openai" | "anthropic";

export interface LLMCompletionRequest {
  provider: LLMProviderId;
  model: string;
  chat: LLMChatRequest;
  maxTokens?: number;
}

export interface LLMCompletionResult {
  provider: LLMProviderId;
  model: string;
  content: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export interface LLMProviderDefinition {
  id: LLMProviderId;
  name: string;
  models: Array<{ id: string; label: string }>;
  configured: boolean;
}

export interface LLMProvider {
  id: LLMProviderId;
  isConfigured(): boolean;
  complete(request: Omit<LLMCompletionRequest, "provider">): Promise<LLMCompletionResult>;
}

export class LLMProviderError extends Error {
  constructor(
    message: string,
    readonly provider: LLMProviderId,
    readonly status?: number,
  ) {
    super(message);
    this.name = "LLMProviderError";
  }
}
