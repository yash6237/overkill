import type { WorkloadLine } from "@/lib/workload/schema";

export function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "Test line",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 100_000,
    inputTokens: 2_000,
    outputTokens: 500,
    task: "chat",
    quality: "good_enough",
    repeatedPrefixShare: 0,
    deferrableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  };
}
