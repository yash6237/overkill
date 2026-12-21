import type { Model, TokenRates } from "@/lib/catalog";
import {
  BATCH_CACHE_HIT_RATE,
  MAX_CACHE_HIT_RATE,
  MINUTES_PER_MONTH,
  NEW_CLAUDE_TOKENIZER_FACTOR,
} from "./assumptions";

/** The parts of a workload line that determine its cost. */
export interface Traffic {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixShare: number;
  deferrableShare: number;
}

/** A complete way of serving one line. Costs are always computed from a whole plan. */
export interface Plan {
  model: Model;
  /** Send the deferrable share through batch or off-peak pricing. */
  defer: boolean;
  cache: boolean;
  /** Send this share of live requests to a smaller model. */
  route: { model: Model; share: number } | null;
}

interface Stream {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  prefixTokens: number;
  deferred: boolean;
  cache: boolean;
}

export function ratesFor(model: Model, inputTokens: number): TokenRates {
  return model.longPrompt && inputTokens > model.longPrompt.aboveTokens
    ? model.longPrompt.rates
    : model.rates;
}

/**
 * Chance that the previous request with the same prefix arrived within the cache lifetime, treating
 * arrivals as random (Poisson). This is what stops us promising caching savings to someone who
 * sends ten requests a day.
 */
export function cacheHitRate(requestsPerMonth: number, ttlMinutes: number): number {
  const expectedArrivals = (requestsPerMonth * ttlMinutes) / MINUTES_PER_MONTH;
  return Math.min(1 - Math.exp(-expectedArrivals), MAX_CACHE_HIT_RATE);
}

function streamCost(model: Model, stream: Stream): number {
  const rates = ratesFor(model, stream.inputTokens);
  const { cache, deferred } = model;
  const multiplier = stream.deferred && deferred ? deferred.priceMultiplier : 1;

  const cacheable =
    stream.cache &&
    cache !== null &&
    rates.cacheRead !== null &&
    rates.cacheWrite !== null &&
    stream.prefixTokens >= cache.minPrefixTokens &&
    (!stream.deferred || deferred?.stacksWithCache === true);

  let inputCost = stream.inputTokens * rates.input;
  if (cacheable) {
    const steadyRate = cacheHitRate(stream.requests, cache.ttlMinutes);
    const hitRate = stream.deferred ? Math.min(steadyRate, BATCH_CACHE_HIT_RATE) : steadyRate;
    const prefixRate = hitRate * rates.cacheRead! + (1 - hitRate) * rates.cacheWrite!;
    inputCost =
      (stream.inputTokens - stream.prefixTokens) * rates.input + stream.prefixTokens * prefixRate;
  }

  const perRequest = (inputCost + stream.outputTokens * rates.output) / 1_000_000;
  return stream.requests * perRequest * multiplier;
}

/** Restates token counts for a model whose tokenizer splits the same text differently. */
export function tokenFactor(from: Model, to: Model): number {
  return from.tokenizer === "claude-v1" && to.tokenizer === "claude-v2"
    ? NEW_CLAUDE_TOKENIZER_FACTOR
    : 1;
}

/**
 * Monthly cost in USD of serving `traffic` with `plan`. Token counts in `traffic` were measured on
 * `measuredOn`, the model the user runs today.
 */
export function planCost(traffic: Traffic, plan: Plan, measuredOn: Model): number {
  const deferredShare = plan.defer && plan.model.deferred ? traffic.deferrableShare : 0;
  const live = traffic.requestsPerMonth * (1 - deferredShare);
  const routedShare = plan.route?.share ?? 0;

  const cost = (model: Model, requests: number, deferred: boolean): number => {
    if (requests <= 0) return 0;
    const factor = tokenFactor(measuredOn, model);
    const inputTokens = traffic.inputTokens * factor;
    return streamCost(model, {
      requests,
      inputTokens,
      outputTokens: traffic.outputTokens * factor,
      prefixTokens: inputTokens * traffic.repeatedPrefixShare,
      deferred,
      cache: plan.cache,
    });
  };

  return (
    cost(plan.model, live * (1 - routedShare), false) +
    (plan.route ? cost(plan.route.model, live * routedShare, false) : 0) +
    cost(plan.model, traffic.requestsPerMonth * deferredShare, true)
  );
}
