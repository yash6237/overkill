import { findModel } from "@/lib/catalog/models";
import type { TaskType } from "@/lib/catalog/types";
import { TASK_TYPES } from "@/lib/workload/constants";

/**
 * One workload passed in the URL hash, so the embeddable widget can hand its numbers to the full
 * tool. The hash never reaches a server, and every value is checked before it is used.
 */
export interface Prefill {
  modelId: string;
  task: TaskType;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
}

export function prefillHash(prefill: Prefill): string {
  const params = new URLSearchParams({
    model: prefill.modelId,
    task: prefill.task,
    requests: String(prefill.requestsPerMonth),
    in: String(prefill.inputTokens),
    out: String(prefill.outputTokens),
  });
  return `#prefill&${params}`;
}

const positive = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

export function readPrefill(hash: string): Prefill | null {
  if (!hash.startsWith("#prefill&")) return null;
  const params = new URLSearchParams(hash.slice("#prefill&".length));
  const modelId = params.get("model") ?? "";
  const task = params.get("task") as TaskType;
  const requestsPerMonth = positive(params.get("requests"));
  const inputTokens = positive(params.get("in"));
  const outputTokens = positive(params.get("out"));
  if (!findModel(modelId) || !TASK_TYPES.includes(task)) return null;
  if (!requestsPerMonth || !inputTokens || !outputTokens) return null;
  return { modelId, task, requestsPerMonth, inputTokens, outputTokens };
}
