export type ProviderId =
  "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | "together";

export type TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/** Ordered best to worst. */
export type Tier = "frontier" | "strong" | "capable" | "light";

/** All rates are USD per 1M tokens. */
export interface TokenRates {
  input: number;
  output: number;
  cacheRead: number | null;
  /** What it costs to put a token in the cache. Equals `input` when writes carry no surcharge. */
  cacheWrite: number | null;
}

export interface CachePolicy {
  /** Prefixes shorter than this are silently not cached. */
  minPrefixTokens: number;
  /** How long an unused entry can be relied on to survive. */
  ttlMinutes: number;
  /** True when the provider caches without any code change. */
  automatic: boolean;
}

export interface DeferredPolicy {
  kind: "batch" | "off-peak";
  /** 0.5 means half price. */
  priceMultiplier: number;
  /** Whether cached-input pricing also applies to deferred requests. */
  stacksWithCache: boolean;
}

export interface Model {
  id: string;
  name: string;
  provider: ProviderId;
  size: "flagship" | "mid" | "small";
  rates: TokenRates;
  /** Some providers reprice the entire request above a prompt-length threshold. */
  longPrompt?: { aboveTokens: number; rates: TokenRates };
  cache: CachePolicy | null;
  deferred: DeferredPolicy | null;
  contextWindow: number;
  /** Older models can be selected as "what we run today" but are never recommended. */
  legacy?: true;
  openWeight?: true;
  /** Same weights on two providers share this key, so we never show both as separate choices. */
  weights?: string;
  /** Anthropic documents ~30% more tokens for the same text on its newer tokenizer. */
  tokenizer?: "claude-v1" | "claude-v2";
  /** Shown next to the model wherever it is recommended. */
  caveat?: string;
}

export interface Provider {
  id: ProviderId;
  name: string;
  pricingUrl: string;
}
