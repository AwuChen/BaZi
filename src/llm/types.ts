export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** Provider-agnostic request ready to send to an LLM API. */
export interface LLMChatRequest {
  /** Complete system instruction — never truncated by this library. */
  system: string;
  /** Conversation turns excluding system. */
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}

/** OpenAI Chat Completions API shape. */
export interface OpenAIChatPayload {
  model: string;
  messages: ChatMessage[];
}

/** Anthropic Messages API shape. */
export interface AnthropicChatPayload {
  model: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  max_tokens: number;
}

export interface LLMRequestMetadata {
  variantId: string;
  systemCharCount: number;
  messageCount: number;
  totalCharCount: number;
}
