import type { TaskType } from "@/lib/catalog";

/** Everything the engine assumes rather than measures. Rendered on /methodology. */

/** Minutes in an average month (365.25 / 12 days). */
export const MINUTES_PER_MONTH = 43_830;

/** Even steady traffic misses sometimes: deploys, prompt edits, cold regions. */
export const MAX_CACHE_HIT_RATE = 0.95;

/**
 * Anthropic reports 30% to 98% cache hits inside batches because requests run concurrently.
 * We take a value near the bottom third of that range for every provider whose discounts stack.
 * https://platform.claude.com/docs/en/build-with-claude/batch-processing
 */
export const BATCH_CACHE_HIT_RATE = 0.5;

/**
 * Share of live requests a router can send one quality tier down.
 * RouteLLM kept 95% of GPT-4's quality while cutting cost by over 85% on MT Bench, 45% on MMLU and
 * 35% on GSM8K. The spread shows how much this depends on the traffic, so we stay below the worst of
 * those results, and lower still where one bad step ruins the whole run. Classification gets none:
 * its requests are already uniformly easy, so the right move is a smaller model for all of them.
 * https://lmsys.org/blog/2024-07-01-routellm/
 */
export const EASY_REQUEST_SHARE: Record<TaskType, number> = {
  chat: 0.3,
  rag: 0.3,
  summarisation: 0.3,
  code: 0.2,
  agentic: 0.1,
  classification: 0,
};

/** Anthropic: "approximately 30% more tokens for the same text" on Claude 4.7 and later. */
export const NEW_CLAUDE_TOKENIZER_FACTOR = 1.3;

/** Changing model costs engineering and eval time, so it must save at least this share. */
export const MIN_SWITCH_SAVING = 0.1;

/** Stay with the current provider if it lands within this margin of the cheapest option. */
export const SAME_PROVIDER_MARGIN = 0.1;

/** A router is one more thing to run. Below this share of the line's cost it is not worth it. */
export const MIN_ROUTING_SAVING = 0.05;

/** The assignment's stated Meterline discount: flat 20% off list price. */
export const METERLINE_DISCOUNT = 0.2;

export const HIGH_SAVINGS_USD = 1_000;
export const LOW_SAVINGS_USD = 50;
/** At or below this share of spend we call the setup efficient, whatever the dollar figure. */
export const EFFICIENT_SHARE = 0.05;
