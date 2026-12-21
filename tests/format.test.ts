import { describe, expect, it } from "vitest";
import { formatRate, formatUsd } from "@/lib/format";

describe("money formatting", () => {
  it("shows cents only on small amounts", () => {
    expect([48_897.4, 99.5, 0.001].map(formatUsd)).toEqual(["$48,897", "$99.50", "$0"]);
  });

  it("writes token prices the way price pages do", () => {
    expect([10, 2.5, 0.4, 0.0125].map(formatRate)).toEqual(["$10", "$2.50", "$0.40", "$0.0125"]);
  });
});
