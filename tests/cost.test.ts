import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/catalog";
import { cacheHitRate, planCost, type Plan } from "@/lib/engine/cost";
import { makeLine } from "./helpers";

const plan = (modelId: string, overrides: Partial<Plan> = {}): Plan => ({
  model: getModel(modelId),
  defer: false,
  cache: false,
  route: null,
  ...overrides,
});

describe("planCost", () => {
  it("prices plain traffic from published per-token rates", () => {
    // 100k requests: 200M input x $2 + 50M output x $10 = $400 + $500
    const line = makeLine();
    expect(planCost(line, plan("claude-sonnet-5-5"), getModel(line.modelId))).toBeCloseTo(900, 6);
  });

  it("halves only the deferrable share on batch pricing", () => {
    // $900 with 40% at half price: 540 + 180
    const line = makeLine({ deferrableShare: 0.4 });
    const cost = planCost(line, plan("claude-sonnet-5-5", { defer: true }), getModel(line.modelId));
    expect(cost).toBeCloseTo(720, 6);
  });

  it("charges cache reads for hits and cache writes for misses", () => {
    // 10M requests a month keeps the cache warm, so the 95% hit-rate cap applies.
    // Prefix 1,500 tokens: 0.95 x $0.10 + 0.05 x $2.50 = $0.22 per 1M.
    // Per request: 500 x $2 + 1,500 x $0.22 + 500 x $10 = 6,330 / 1M.
    const line = makeLine({ requestsPerMonth: 10_000_000, repeatedPrefixShare: 0.75 });
    const cost = planCost(line, plan("claude-sonnet-5-5", { cache: true }), getModel(line.modelId));
    expect(cost).toBeCloseTo(63_300, 4);
  });

  it("ignores caching when the prefix is under the provider's minimum", () => {
    // Gemini 4 models need 4,096 tokens. This prefix is 1,800.
    const line = makeLine({ modelId: "gemini-4-neon", repeatedPrefixShare: 0.9 });
    const model = getModel(line.modelId);
    expect(planCost(line, plan(model.id, { cache: true }), model)).toBe(
      planCost(line, plan(model.id), model),
    );
  });

  it("does not stack batch and cache discounts where the provider does not", () => {
    // Groq bills every batch token at 50% regardless of cache status.
    const line = makeLine({
      modelId: "groq/gpt-oss-120b",
      repeatedPrefixShare: 0.9,
      deferrableShare: 1,
    });
    const model = getModel(line.modelId);
    expect(planCost(line, plan(model.id, { defer: true, cache: true }), model)).toBeCloseTo(
      planCost(line, plan(model.id), model) / 2,
      6,
    );
  });

  it("uses long-prompt rates above the threshold", () => {
    // Haiku 5.5 reprices the whole request over 100k tokens: 150k x $0.50 + 1k x $2.50.
    const line = makeLine({
      modelId: "claude-haiku-5-5",
      requestsPerMonth: 1_000,
      inputTokens: 150_000,
      outputTokens: 1_000,
    });
    expect(planCost(line, plan("claude-haiku-5-5"), getModel(line.modelId))).toBeCloseTo(77.5, 6);
  });

  it("restates tokens when moving from the old Claude tokenizer to the new one", () => {
    const line = makeLine({ modelId: "claude-sonnet-4-6" });
    const cost = planCost(line, plan("claude-sonnet-5-5"), getModel("claude-sonnet-4-6"));
    expect(cost).toBeCloseTo(900 * 1.3, 6);
  });
});

describe("cacheHitRate", () => {
  it("is near zero for sparse traffic and capped for dense traffic", () => {
    expect(cacheHitRate(300, 5)).toBeLessThan(0.04);
    expect(cacheHitRate(10_000_000, 5)).toBe(0.95);
  });
});
