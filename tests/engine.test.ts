import { describe, expect, it } from "vitest";
import { MODELS, getModel, meetsTier, tierFor } from "@/lib/catalog";
import { LEVERS, analyseLine, analyseWorkload, verdictFor } from "@/lib/engine";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type WorkloadLine } from "@/lib/workload/schema";
import { makeLine } from "./helpers";

const saving = (result: ReturnType<typeof analyseLine>, lever: string) =>
  result.levers.find((item) => item.lever === lever)!.saving;

/** Every model, task and requirement, with two traffic shapes: 1,000+ lines. */
function everyLine(): WorkloadLine[] {
  return MODELS.flatMap((model) =>
    TASK_TYPES.flatMap((task) =>
      QUALITY_REQUIREMENTS.flatMap((quality) => [
        makeLine({
          modelId: model.id,
          task,
          quality,
          repeatedPrefixShare: 0.8,
          deferrableShare: 0.5,
          inputTokens: 6_000,
        }),
        makeLine({
          modelId: model.id,
          task,
          quality,
          repeatedPrefixShare: 0.3,
          deferrableShare: 1,
          requestsPerMonth: 900,
        }),
      ]),
    ),
  );
}

describe("levers are not double-counted", () => {
  it("adds up to exactly current minus optimised for every model, task and requirement", () => {
    for (const line of everyLine()) {
      const result = analyseLine(line);
      const total = result.levers.reduce((sum, lever) => sum + lever.saving, 0);
      expect(total).toBeCloseTo(result.currentCost - result.optimisedCost, 6);
      expect(result.optimisedCost).toBeGreaterThan(0);
      expect(result.optimisedCost).toBeLessThanOrEqual(result.currentCost + 1e-9);
    }
  });

  it("values caching on the recommended model, not on the one being replaced", () => {
    const line = makeLine({
      modelId: "gpt-6.3-astra",
      task: "classification",
      quality: "good_enough",
      inputTokens: 4_000,
      repeatedPrefixShare: 0.9,
      requestsPerMonth: 1_000_000,
    });
    const result = analyseLine(line);
    expect(result.recommendedModelId).not.toBe("gpt-6.3-astra");

    // Caching the same prefix on Astra would "save" 1M x 3,600 x ($8.00 - $0.88) / 1M = $25,632.
    const cachingOnReplacedModel = 25_632;
    const recommended = getModel(result.recommendedModelId);
    const mostItCanSave = (1_000_000 * 3_600 * recommended.rates.input) / 1_000_000;
    expect(saving(result, "caching")).toBeLessThanOrEqual(mostItCanSave);
    expect(saving(result, "caching")).toBeLessThan(cachingOnReplacedModel / 10);
  });

  it("counts nothing for levers the user already uses", () => {
    const result = analyseLine(
      makeLine({
        repeatedPrefixShare: 0.8,
        deferrableShare: 0.5,
        alreadyCaching: true,
        alreadyBatching: true,
      }),
    );
    expect(saving(result, "caching")).toBe(0);
    expect(saving(result, "batch")).toBe(0);
  });
});

describe("recommendations", () => {
  it("never recommends a legacy, excluded or below-bar model, and never a dearer one", () => {
    const excluded = new Set(["deepseek", "together"]);
    for (const line of everyLine()) {
      const result = analyseLine(line, excluded);
      if (result.recommendedModelId === line.modelId) continue;
      const model = getModel(result.recommendedModelId);
      expect(model.legacy).toBeUndefined();
      expect(excluded.has(model.provider)).toBe(false);
      expect(meetsTier(tierFor(model.id, line.task), result.requiredTier)).toBe(true);
      expect(saving(result, "downgrade")).toBeGreaterThan(0);
    }
  });

  it("never routes requests below the bar when everything must stay frontier", () => {
    const result = analyseLine(makeLine({ modelId: "claude-fable-5-2", quality: "frontier" }));
    expect(saving(result, "routing")).toBe(0);
    expect(tierFor(result.recommendedModelId, "chat")).toBe("frontier");
  });

  it("does not suggest a model whose context window is too small", () => {
    const result = analyseLine(
      makeLine({
        modelId: "gemini-4-neon",
        inputTokens: 200_000,
        task: "classification",
        quality: "cheapest",
      }),
    );
    expect(result.options.every((option) => getModel(option.modelId).contextWindow > 200_000)).toBe(
      true,
    );
  });

  it("reports the output growth at which a switch stops paying off", () => {
    const line = makeLine({ modelId: "gpt-6.3-astra" });
    const result = analyseLine(line);
    expect(result.breakEvenOutputMultiple).toBeGreaterThan(1);
    expect(
      analyseLine({ ...line, modelId: result.recommendedModelId }).breakEvenOutputMultiple,
    ).toBeNull();
  });
});

describe("honesty", () => {
  it("finds nothing to sell to a workload that is already efficient", () => {
    const report = analyseWorkload({
      lines: [makeLine({ modelId: "gpt-6-luna", task: "classification", quality: "cheapest" })],
      excludedProviders: [],
    });
    expect(report.verdict).toBe("efficient");
    expect(report.monthlySavings).toBeLessThan(50);
  });

  it("classifies savings at the brief's thresholds", () => {
    expect(verdictFor(1_000.01, 5_000)).toBe("high");
    expect(verdictFor(1_000, 5_000)).toBe("moderate");
    expect(verdictFor(49.99, 60)).toBe("efficient");
    expect(verdictFor(400, 20_000)).toBe("efficient");
  });

  it("totals lines and keeps Meterline's 20% separate from the headline savings", () => {
    const report = analyseWorkload({
      lines: [
        makeLine({ modelId: "gpt-6.3-astra" }),
        makeLine({ id: "line-2", modelId: "gpt-4o" }),
      ],
      excludedProviders: [],
    });
    expect(report.meterlineMonthly).toBeCloseTo(report.optimisedMonthly * 0.2, 6);
    expect(report.annualSavings).toBeCloseTo(
      (report.currentMonthly - report.optimisedMonthly) * 12,
      6,
    );
    expect(LEVERS.reduce((sum, lever) => sum + report.leverSavings[lever], 0)).toBeCloseTo(
      report.monthlySavings,
      6,
    );
  });
});
