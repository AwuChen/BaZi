import { buildFullSystemContent } from "./assemble.js";
import type {
  AnthropicChatPayload,
  ChatMessage,
  LLMChatRequest,
  LLMRequestMetadata,
  OpenAIChatPayload,
} from "./types.js";
import type { ChatSystemPrompt } from "../types/persona.js";

export class FutureSelfChatSession {
  readonly prompt: ChatSystemPrompt;
  readonly system: string;
  private history: Array<{ role: "user" | "assistant"; content: string }> = [];

  constructor(prompt: ChatSystemPrompt) {
    this.prompt = prompt;
    this.system = buildFullSystemContent(prompt);
  }

  /** Immutable full system content — safe to cache for the session lifetime. */
  getFullSystemContent(): string {
    return this.system;
  }

  appendUserMessage(content: string): void {
    this.history.push({ role: "user", content });
  }

  appendAssistantMessage(content: string): void {
    this.history.push({ role: "assistant", content });
  }

  /**
   * Build a provider-agnostic request for the next LLM call.
   * Always includes the complete system prompt.
   */
  toLLMRequest(): LLMChatRequest {
    return {
      system: this.system,
      messages: [...this.history],
    };
  }

  toOpenAIPayload(model: string): OpenAIChatPayload {
    const request = this.toLLMRequest();
    return {
      model,
      messages: [
        { role: "system", content: request.system },
        ...request.messages.map(
          (message): ChatMessage => ({
            role: message.role,
            content: message.content,
          }),
        ),
      ],
    };
  }

  toAnthropicPayload(model: string, maxTokens: number): AnthropicChatPayload {
    const request = this.toLLMRequest();
    return {
      model,
      system: request.system,
      messages: request.messages,
      max_tokens: maxTokens,
    };
  }

  getMetadata(): LLMRequestMetadata {
    const request = this.toLLMRequest();
    const totalCharCount =
      request.system.length +
      request.messages.reduce((sum, message) => sum + message.content.length, 0);

    return {
      variantId: this.prompt.variantId,
      systemCharCount: request.system.length,
      messageCount: request.messages.length,
      totalCharCount,
    };
  }
}

export function createChatSession(prompt: ChatSystemPrompt): FutureSelfChatSession {
  return new FutureSelfChatSession(prompt);
}

/** One-shot helper: full system + a single user turn, no history. */
export function buildInitialLLMRequest(
  prompt: ChatSystemPrompt,
  userMessage?: string,
): LLMChatRequest {
  const session = createChatSession(prompt);
  if (userMessage) {
    session.appendUserMessage(userMessage);
  }
  return session.toLLMRequest();
}

/** @deprecated Use FutureSelfChatSession.toOpenAIPayload() for full fidelity. */
export function toOpenAIMessages(prompt: ChatSystemPrompt): ChatMessage[] {
  const session = createChatSession(prompt);
  return session.toOpenAIPayload("gpt-4o").messages;
}
