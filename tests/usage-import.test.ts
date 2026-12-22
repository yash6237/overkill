import { describe, expect, it } from "vitest";
import { fromUsage } from "@/components/tool/draft";
import { parseCsv } from "@/lib/usage-import/csv";
import { matchModel, readUsageCsv, toMonthlyUsage } from "@/lib/usage-import";

/** Shaped like OpenAI's usage data grouped by model and batch: cached tokens sit inside input. */
const OPENAI = [
  "start_time,end_time,model,batch,num_model_requests,input_tokens,input_cached_tokens,output_tokens",
  "1764547200,1764633600,gpt-4o-2024-08-06,false,1000,3000000,2000000,300000",
  "1764547200,1764633600,gpt-4o-2024-08-06,true,1000,3000000,0,300000",
  "1767139200,1767225600,gpt-4o-2024-08-06,false,1000,3000000,1000000,300000",
  "1767139200,1767225600,gpt-4o-mini,false,500,500000,0,50000",
].join("\n");

/** Shaped like Anthropic's usage data: input, cache reads and cache writes are separate, no requests. */
const ANTHROPIC = [
  "usage_date_utc,model,workspace,uncached_input_tokens,cache_read_input_tokens,cache_creation_input_tokens,output_tokens",
  "2026-11-01,claude-sonnet-4-6-20260201,Default,1000000,8000000,1000000,500000",
  "2026-11-30,claude-sonnet-4-6-20260201,Default,1000000,8000000,1000000,500000",
  "2026-11-30,some-fine-tune,Default,10,0,0,10",
].join("\r\n");

describe("parseCsv", () => {
  it("handles quotes, doubled quotes, commas inside quotes and CRLF", () => {
    expect(parseCsv('\ufeffa,b\r\n"1,234","say ""hi"""\r\n\r\n', 10)).toEqual([
      ["a", "b"],
      ["1,234", 'say "hi"'],
    ]);
  });
});

describe("matchModel", () => {
  it("matches dated snapshots, display names and provider prefixes to our catalog", () => {
    expect(matchModel("gpt-4o-2024-08-06")).toBe("gpt-4o");
    expect(matchModel("Claude Sonnet 4.6")).toBe("claude-sonnet-4-6");
    expect(matchModel("anthropic/claude-haiku-4-5-20251001")).toBe("claude-haiku-4-5");
    expect(matchModel("my-fine-tune")).toBeNull();
  });
});

describe("readUsageCsv", () => {
  it("adds up OpenAI rows per model, keeps cached tokens inside input and measures batch share", () => {
    const result = readUsageCsv(OPENAI);
    if (!result.ok) throw new Error(result.message);
    const [gpt4o, mini] = result.models;
    expect(gpt4o).toMatchObject({
      modelId: "gpt-4o",
      requests: 3000,
      inputTokens: 9_000_000,
      cacheReadTokens: 3_000_000,
      outputTokens: 900_000,
    });
    expect(gpt4o.batchShare).toBeCloseTo(1 / 3);
    expect(mini.modelId).toBe("gpt-4o-mini");
    // 1 Dec to 31 Dec, counting both days.
    expect(result.months).toBeCloseTo(31 / 30.4375);
  });

  it("adds Anthropic's separate cache columns to input and reports missing request counts", () => {
    const result = readUsageCsv(ANTHROPIC);
    if (!result.ok) throw new Error(result.message);
    const sonnet = result.models.find((model) => model.modelId === "claude-sonnet-4-6");
    expect(sonnet).toMatchObject({
      requests: null,
      inputTokens: 20_000_000,
      cacheReadTokens: 16_000_000,
    });
    expect(result.models.find((model) => model.fileModel === "some-fine-tune")?.modelId).toBeNull();
    expect(result.months).toBeCloseTo(30 / 30.4375);
  });

  it("rejects files without a model column or without token columns", () => {
    expect(readUsageCsv("date,cost\n2026-12-01,12")).toMatchObject({ ok: false });
    expect(readUsageCsv("model,cost\ngpt-4o,12")).toMatchObject({ ok: false });
    expect(readUsageCsv("model,input_tokens,output_tokens")).toMatchObject({ ok: false });
  });
});

describe("toMonthlyUsage", () => {
  it("turns totals into per-request averages and asks for requests when the file has none", () => {
    const result = readUsageCsv(ANTHROPIC);
    if (!result.ok) throw new Error(result.message);
    const sonnet = result.models[0];
    expect(toMonthlyUsage(sonnet, result.months)).toBeNull();

    const usage = toMonthlyUsage(sonnet, 1, 10_000);
    expect(usage).toMatchObject({
      requestsPerMonth: 10_000,
      inputTokens: 2_000,
      outputTokens: 100,
    });
    expect(usage?.cachedShare).toBeCloseTo(0.8);
  });

  it("marks task and quality as guesses and caching already in use", () => {
    const result = readUsageCsv(OPENAI);
    if (!result.ok) throw new Error(result.message);
    const usage = toMonthlyUsage(result.models[0], 1);
    if (!usage) throw new Error("expected usage");
    const line = fromUsage(usage, "a");
    expect(line).toMatchObject({
      modelId: "gpt-4o",
      requestsPerMonth: "3,000",
      inputTokens: "3,000",
      outputTokens: "300",
      repeatedPrefix: 33,
      alreadyCaching: true,
      deferrable: 33,
      alreadyBatching: true,
      inferred: ["task", "quality"],
    });
  });
});
