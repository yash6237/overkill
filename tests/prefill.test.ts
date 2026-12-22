import { describe, expect, it } from "vitest";
import { prefillHash, readPrefill } from "@/lib/prefill";

const PREFILL = {
  modelId: "gpt-4o",
  task: "chat" as const,
  requestsPerMonth: 50_000,
  inputTokens: 2_000,
  outputTokens: 300,
};

describe("embed hand-over", () => {
  it("reads back exactly what the calculator wrote", () => {
    expect(readPrefill(prefillHash(PREFILL))).toEqual(PREFILL);
  });

  it("ignores unknown models, unknown tasks and numbers that are not positive whole numbers", () => {
    const hash = (change: Record<string, string>) =>
      "#prefill&" +
      new URLSearchParams({
        model: "gpt-4o",
        task: "chat",
        requests: "5",
        in: "5",
        out: "5",
        ...change,
      });
    expect(readPrefill(hash({}))).not.toBeNull();
    expect(readPrefill(hash({ model: "gpt-99" }))).toBeNull();
    expect(readPrefill(hash({ task: "poetry" }))).toBeNull();
    expect(readPrefill(hash({ requests: "-5" }))).toBeNull();
    expect(readPrefill(hash({ in: "1.5" }))).toBeNull();
    expect(readPrefill(hash({ out: "1e400" }))).toBeNull();
    expect(readPrefill("#workload")).toBeNull();
  });
});
