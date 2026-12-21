import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BENCHMARKS, MODELS, PROVIDERS, PROVIDER_IDS, tierFor } from "@/lib/catalog";

const sources = readFileSync("PRICING_SOURCES.md", "utf8").split(/\r?\n/);

describe("catalog", () => {
  it("matches PRICING_SOURCES.md for every model", () => {
    for (const model of MODELS) {
      const start = sources.findIndex((line) => line.startsWith(`- ${model.name}: `));
      expect(start, `${model.name} is missing from PRICING_SOURCES.md`).toBeGreaterThan(-1);
      expect(sources[start]).toContain(
        `input $${model.rates.input} / output $${model.rates.output} per 1M tokens`,
      );
      expect(sources[start]).toContain(PROVIDERS[model.provider].pricingUrl);
      expect(sources[start]).toMatch(/checked \d{4}-\d{2}-\d{2}$/);
      if (model.rates.cacheRead !== null) {
        expect(sources[start + 1]).toContain(
          `write $${model.rates.cacheWrite} / read $${model.rates.cacheRead} per 1M tokens`,
        );
      }
    }
  });

  it("covers the providers and sizes the product promises", () => {
    for (const provider of PROVIDER_IDS) {
      const current = MODELS.filter((model) => model.provider === provider && !model.legacy);
      const sizes = new Set(current.map((model) => model.size));
      expect(sizes.has("flagship") && sizes.has("small"), provider).toBe(true);
    }
    expect(MODELS.some((model) => model.openWeight)).toBe(true);
  });

  it("only scores models that exist, and treats unscored ones as light", () => {
    const ids = new Set(MODELS.map((model) => model.id));
    expect(Object.keys(BENCHMARKS).every((id) => ids.has(id))).toBe(true);
    expect(tierFor("groq/gpt-oss-120b", "code")).toBe("light");
  });
});
