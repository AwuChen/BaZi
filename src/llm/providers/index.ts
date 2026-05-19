import { OpenAIProvider } from "./openai.js";
import { AnthropicProvider } from "./anthropic.js";
import type {
  LLMCompletionRequest,
  LLMCompletionResult,
  LLMProvider,
  LLMProviderDefinition,
  LLMProviderId,
} from "./types.js";
import { LLMProviderError } from "./types.js";

const OPENAI_MODELS = [
  { id: "gpt-4o", label: "GPT-4o" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini" },
  { id: "gpt-4.1", label: "GPT-4.1" },
  { id: "gpt-4.1-mini", label: "GPT-4.1 Mini" },
];

const ANTHROPIC_MODELS = [
  { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
  { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
  { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
];

export interface ProviderRegistryConfig {
  openaiApiKey?: string;
  anthropicApiKey?: string;
  defaultProvider?: LLMProviderId;
  defaultOpenAIModel?: string;
  defaultAnthropicModel?: string;
}

export class ProviderRegistry {
  private readonly providers: Record<LLMProviderId, LLMProvider>;

  readonly defaultProvider: LLMProviderId;
  readonly defaultModels: Record<LLMProviderId, string>;

  constructor(config: ProviderRegistryConfig = {}) {
    this.providers = {
      openai: new OpenAIProvider(config.openaiApiKey ?? process.env.OPENAI_API_KEY),
      anthropic: new AnthropicProvider(
        config.anthropicApiKey ?? process.env.ANTHROPIC_API_KEY,
      ),
    };

    this.defaultProvider =
      config.defaultProvider ??
      (process.env.LLM_PROVIDER as LLMProviderId | undefined) ??
      "openai";

    this.defaultModels = {
      openai:
        config.defaultOpenAIModel ??
        process.env.OPENAI_MODEL ??
        "gpt-4o-mini",
      anthropic:
        config.defaultAnthropicModel ??
        process.env.ANTHROPIC_MODEL ??
        "claude-sonnet-4-20250514",
    };
  }

  getProvider(id: LLMProviderId): LLMProvider {
    return this.providers[id];
  }

  listProviders(): LLMProviderDefinition[] {
    return [
      {
        id: "openai",
        name: "OpenAI",
        models: OPENAI_MODELS,
        configured: this.providers.openai.isConfigured(),
      },
      {
        id: "anthropic",
        name: "Anthropic",
        models: ANTHROPIC_MODELS,
        configured: this.providers.anthropic.isConfigured(),
      },
    ];
  }

  resolveDefaults(provider?: LLMProviderId): {
    provider: LLMProviderId;
    model: string;
  } {
    const resolvedProvider = provider ?? this.defaultProvider;
    return {
      provider: resolvedProvider,
      model: this.defaultModels[resolvedProvider],
    };
  }

  async complete(request: LLMCompletionRequest): Promise<LLMCompletionResult> {
    const provider = this.getProvider(request.provider);
    if (!provider.isConfigured()) {
      throw new LLMProviderError(
        `${request.provider} is not configured — set the API key in .env`,
        request.provider,
      );
    }
    return provider.complete(request);
  }
}

let defaultRegistry: ProviderRegistry | undefined;

export function getProviderRegistry(): ProviderRegistry {
  if (!defaultRegistry) {
    defaultRegistry = new ProviderRegistry();
  }
  return defaultRegistry;
}

export function resetProviderRegistry(config?: ProviderRegistryConfig): ProviderRegistry {
  defaultRegistry = new ProviderRegistry(config);
  return defaultRegistry;
}

export { OpenAIProvider } from "./openai.js";
export { AnthropicProvider } from "./anthropic.js";
export type {
  LLMProviderId,
  LLMCompletionRequest,
  LLMCompletionResult,
  LLMProviderDefinition,
} from "./types.js";
export { LLMProviderError } from "./types.js";
