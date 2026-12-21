import type { CachePolicy, DeferredPolicy, Model, TokenRates } from "./types";

/**
 * Every number in this file is listed with its source URL in PRICING_SOURCES.md.
 * Change a price here and there in the same commit; tests/catalog.test.ts fails if they drift.
 */
export const PRICES_CHECKED_ON = "2026-12-21";

const rates = (
  input: number,
  output: number,
  cacheRead: number | null = null,
  cacheWrite: number | null = cacheRead === null ? null : input,
): TokenRates => ({ input, output, cacheRead, cacheWrite });

const BATCH_STACKS: DeferredPolicy = { kind: "batch", priceMultiplier: 0.5, stacksWithCache: true };
const BATCH_ONLY: DeferredPolicy = { kind: "batch", priceMultiplier: 0.5, stacksWithCache: false };
const OFF_PEAK: DeferredPolicy = { kind: "off-peak", priceMultiplier: 0.5, stacksWithCache: true };

const cache = (minPrefixTokens: number, ttlMinutes: number, automatic: boolean): CachePolicy => ({
  minPrefixTokens,
  ttlMinutes,
  automatic,
});

const OPENAI_CACHE = cache(1024, 30, true);
const OPENAI_LEGACY_CACHE = cache(1024, 5, true);
const GEMINI_CACHE = cache(4096, 5, true);
const MISTRAL_CACHE = cache(64, 5, false);
const DEEPSEEK_CACHE = cache(1024, 60, true);
const GROQ_CACHE = cache(1024, 120, true);
const TOGETHER_CACHE = cache(1024, 5, false);

const OPENAI_LONG_PROMPT = 272_000;

const DEEPSEEK_CAVEAT =
  "DeepSeek's own API is hosted in China, so check your data-residency rules. The Flash weights are also served by Together AI.";

const GEMINI_CAVEAT =
  "From 12 Jan 2027 Google charges 1.25x input price for cache writes on Gemini 4 models.";

export const MODELS: readonly Model[] = [
  // OpenAI
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    size: "flagship",
    rates: rates(8, 40, 0.4, 10),
    longPrompt: { aboveTokens: OPENAI_LONG_PROMPT, rates: rates(16, 60, 0.8, 20) },
    cache: OPENAI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    size: "mid",
    rates: rates(2, 10, 0.1, 2.5),
    longPrompt: { aboveTokens: OPENAI_LONG_PROMPT, rates: rates(4, 15, 0.2, 5) },
    cache: OPENAI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    provider: "openai",
    size: "mid",
    rates: rates(1, 5, 0.05, 1.25),
    longPrompt: { aboveTokens: OPENAI_LONG_PROMPT, rates: rates(2, 7.5, 0.1, 2.5) },
    cache: OPENAI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    size: "small",
    rates: rates(0.1, 0.5, 0.01, 0.125),
    longPrompt: { aboveTokens: OPENAI_LONG_PROMPT, rates: rates(0.2, 0.75, 0.02, 0.25) },
    cache: OPENAI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "gpt-5.4",
    name: "GPT-5.4",
    provider: "openai",
    size: "flagship",
    legacy: true,
    rates: rates(2.5, 15, 0.25),
    longPrompt: { aboveTokens: OPENAI_LONG_PROMPT, rates: rates(5, 22.5, 0.5) },
    cache: OPENAI_LEGACY_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "gpt-5.4-mini",
    name: "GPT-5.4 mini",
    provider: "openai",
    size: "mid",
    legacy: true,
    rates: rates(0.75, 4.5, 0.075),
    cache: OPENAI_LEGACY_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 400_000,
  },
  {
    id: "gpt-4.1",
    name: "GPT-4.1",
    provider: "openai",
    size: "flagship",
    legacy: true,
    rates: rates(2, 8, 0.5),
    cache: OPENAI_LEGACY_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 1_000_000,
  },
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    size: "flagship",
    legacy: true,
    rates: rates(2.5, 10, 1.25),
    cache: OPENAI_LEGACY_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 128_000,
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    provider: "openai",
    size: "small",
    legacy: true,
    rates: rates(0.15, 0.6, 0.075),
    cache: OPENAI_LEGACY_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 128_000,
  },

  // Anthropic
  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
    size: "flagship",
    tokenizer: "claude-v2",
    rates: rates(8, 40, 0.2, 10),
    cache: cache(512, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    size: "flagship",
    tokenizer: "claude-v2",
    rates: rates(4, 20, 0.2, 5),
    cache: cache(512, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    size: "mid",
    tokenizer: "claude-v2",
    rates: rates(2, 10, 0.1, 2.5),
    cache: cache(512, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    size: "small",
    tokenizer: "claude-v2",
    rates: rates(0.1, 0.5, 0.01, 0.125),
    longPrompt: { aboveTokens: 100_000, rates: rates(0.5, 2.5, 0.05, 0.625) },
    cache: cache(512, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "claude-opus-4-6",
    name: "Claude Opus 4.6",
    provider: "anthropic",
    size: "flagship",
    legacy: true,
    tokenizer: "claude-v1",
    rates: rates(5, 25, 0.5, 6.25),
    cache: cache(4096, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "claude-sonnet-4-6",
    name: "Claude Sonnet 4.6",
    provider: "anthropic",
    size: "mid",
    legacy: true,
    tokenizer: "claude-v1",
    rates: rates(3, 15, 0.3, 3.75),
    cache: cache(1024, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },
  {
    id: "claude-haiku-4-5",
    name: "Claude Haiku 4.5",
    provider: "anthropic",
    size: "small",
    legacy: true,
    tokenizer: "claude-v1",
    rates: rates(1, 5, 0.1, 1.25),
    cache: cache(4096, 5, false),
    deferred: BATCH_STACKS,
    contextWindow: 200_000,
  },

  // Google
  {
    id: "gemini-4-carbon",
    name: "Gemini Carbon",
    provider: "google",
    size: "flagship",
    rates: rates(4, 20, 0.2),
    cache: GEMINI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
    caveat: GEMINI_CAVEAT,
  },
  {
    id: "gemini-4-neon",
    name: "Gemini Neon",
    provider: "google",
    size: "flagship",
    rates: rates(3, 15, 0.15),
    cache: GEMINI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
    caveat: GEMINI_CAVEAT,
  },
  {
    id: "gemini-helium",
    name: "Gemini Helium",
    provider: "google",
    size: "mid",
    rates: rates(1.5, 7.5, 0.075),
    cache: GEMINI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
    caveat: GEMINI_CAVEAT,
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini Hydrogen",
    provider: "google",
    size: "mid",
    rates: rates(1.5, 7.5, 0.075),
    cache: GEMINI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
    caveat: GEMINI_CAVEAT,
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "google",
    size: "small",
    rates: rates(0.3, 2.5, 0.03),
    cache: GEMINI_CACHE,
    deferred: BATCH_STACKS,
    contextWindow: 1_000_000,
  },

  // Mistral
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    provider: "mistral",
    size: "flagship",
    rates: rates(0.7, 2.1, 0.07),
    cache: MISTRAL_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 1_000_000,
  },
  {
    id: "mistral-5-flash",
    name: "Mistral 5 Flash",
    provider: "mistral",
    size: "mid",
    rates: rates(0.21, 0.6, 0.025),
    cache: MISTRAL_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 1_000_000,
  },
  {
    id: "mistral-5-nano",
    name: "Mistral 5 Nano",
    provider: "mistral",
    size: "small",
    rates: rates(0.105, 0.3, 0.0125),
    cache: MISTRAL_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 1_000_000,
  },

  // DeepSeek. Base rates are the peak price; off-peak (all but 35 hours a week) is half.
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    size: "flagship",
    openWeight: true,
    rates: rates(1.32, 3.96, 0.044),
    cache: DEEPSEEK_CACHE,
    deferred: OFF_PEAK,
    contextWindow: 1_000_000,
    caveat: DEEPSEEK_CAVEAT,
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    size: "small",
    openWeight: true,
    weights: "deepseek-v4.1-flash",
    rates: rates(0.3, 1.2, 0.006),
    cache: DEEPSEEK_CACHE,
    deferred: OFF_PEAK,
    contextWindow: 1_000_000,
    caveat: DEEPSEEK_CAVEAT,
  },

  // Open-weight models on hosted providers
  {
    id: "groq/gpt-oss-120b",
    name: "gpt-oss-120b on Groq",
    provider: "groq",
    size: "flagship",
    openWeight: true,
    rates: rates(0.33, 0.71, 0.17),
    cache: GROQ_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 131_072,
  },
  {
    id: "groq/gpt-oss-20b",
    name: "gpt-oss-20b on Groq",
    provider: "groq",
    size: "small",
    openWeight: true,
    rates: rates(0.17, 0.36, 0.09),
    cache: GROQ_CACHE,
    deferred: BATCH_ONLY,
    contextWindow: 131_072,
  },
  {
    id: "together/kimi-k3.1-pro",
    name: "Kimi K3.1 Pro on Together",
    provider: "together",
    size: "flagship",
    openWeight: true,
    rates: rates(2, 10, 0.2),
    cache: TOGETHER_CACHE,
    deferred: null,
    contextWindow: 1_048_576,
  },
  {
    id: "together/deepseek-v4.1-flash",
    name: "DeepSeek V4.1 Flash on Together",
    provider: "together",
    size: "mid",
    openWeight: true,
    weights: "deepseek-v4.1-flash",
    rates: rates(0.24, 0.96, 0.0048),
    cache: TOGETHER_CACHE,
    deferred: null,
    contextWindow: 1_000_000,
  },
  {
    id: "together/glm-5.3-flash",
    name: "GLM-5.3 Flash on Together",
    provider: "together",
    size: "small",
    openWeight: true,
    rates: rates(0.15, 0.5, 0.03),
    cache: TOGETHER_CACHE,
    deferred: null,
    contextWindow: 1_048_575,
  },
];

const byId = new Map(MODELS.map((model) => [model.id, model]));

export const MODEL_IDS = MODELS.map((model) => model.id) as [string, ...string[]];

export function findModel(id: string): Model | undefined {
  return byId.get(id);
}

export function getModel(id: string): Model {
  const model = byId.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}
