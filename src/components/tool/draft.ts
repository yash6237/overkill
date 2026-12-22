import type { ProviderId, QualityRequirement, TaskType } from "@/lib/catalog";
import type { IntakeField, IntakeLine } from "@/lib/intake/schema";
import type { MonthlyUsage } from "@/lib/usage-import";
import { LIMITS } from "@/lib/workload/constants";
import type { Workload, WorkloadLine } from "@/lib/workload/schema";

/** Numbers stay as typed text until submit, so half-finished input is never rewritten or lost. */
export interface DraftLine {
  id: string;
  label: string;
  modelId: string;
  task: TaskType;
  quality: QualityRequirement;
  requestsPerMonth: string;
  inputTokens: string;
  outputTokens: string;
  /** Whole percentages. */
  repeatedPrefix: number;
  deferrable: number;
  alreadyCaching: boolean;
  alreadyBatching: boolean;
  /** Values the AI guessed and the user has not touched yet. */
  inferred: IntakeField[];
}

export interface Draft {
  description: string;
  lines: DraftLine[];
  excludedProviders: ProviderId[];
  /** Set only on the visit that arrived from the embeddable calculator. Never saved. */
  handedOver?: true;
}

export type NumberField = "requestsPerMonth" | "inputTokens" | "outputTokens";
export const NUMBER_FIELDS: readonly NumberField[] = [
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
];

export const fieldId = (lineId: string, field: string) => `${lineId}-${field}`;

export function emptyLine(id: string): DraftLine {
  return {
    id,
    label: "",
    modelId: "gpt-6.2-sol",
    task: "chat",
    quality: "good_enough",
    requestsPerMonth: "",
    inputTokens: "",
    outputTokens: "",
    repeatedPrefix: 0,
    deferrable: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    inferred: [],
  };
}

const UNITS: Record<string, number> = { "": 1, k: 1e3, m: 1e6, b: 1e9 };

/** Reads "40000", "40,000", "40k" and "1.2m". Returns null for anything else. */
export function parseCount(text: string): number | null {
  const match = /^(\d+(?:\.\d+)?)\s*([kmb]?)$/i.exec(text.trim().replace(/[,\s_]/g, ""));
  if (!match) return null;
  return Math.round(Number(match[1]) * UNITS[match[2].toLowerCase()]);
}

export function numberError(field: NumberField, text: string): string | null {
  if (!text.trim()) return "Enter a number.";
  const value = parseCount(text);
  if (value === null) return "Use a number, like 40000 or 40k.";
  if (value < 1) return "Must be at least 1.";
  if (value > LIMITS[field]) return `Must be ${LIMITS[field].toLocaleString("en-US")} or less.`;
  return null;
}

export function fromIntake({ line, inferred }: IntakeLine, id: string): DraftLine {
  return {
    ...emptyLine(id),
    label: line.label,
    modelId: line.modelId,
    task: line.task,
    quality: line.quality,
    requestsPerMonth: line.requestsPerMonth.toLocaleString("en-US"),
    inputTokens: line.inputTokens.toLocaleString("en-US"),
    outputTokens: line.outputTokens.toLocaleString("en-US"),
    repeatedPrefix: Math.round(line.repeatedPrefixShare * 100),
    deferrable: Math.round(line.deferrableShare * 100),
    inferred,
  };
}

/**
 * A usage file says how much each model was used, but not what for, so task and quality are
 * marked as our guess. Cached and batched shares are measured, so they count as already in use.
 */
export function fromUsage(usage: MonthlyUsage, id: string): DraftLine {
  const cached = Math.round(usage.cachedShare * 100);
  const batched = Math.round(usage.batchShare * 100);
  return {
    ...emptyLine(id),
    label: usage.fileModel.slice(0, LIMITS.labelLength),
    modelId: usage.modelId,
    requestsPerMonth: usage.requestsPerMonth.toLocaleString("en-US"),
    inputTokens: usage.inputTokens.toLocaleString("en-US"),
    outputTokens: usage.outputTokens.toLocaleString("en-US"),
    repeatedPrefix: cached,
    deferrable: batched,
    alreadyCaching: cached > 0,
    alreadyBatching: batched > 0,
    inferred: ["task", "quality"],
  };
}

/** Call only once every number field has passed `numberError`. */
export function toWorkload(draft: Draft): Workload {
  return {
    excludedProviders: draft.excludedProviders,
    lines: draft.lines.map((line): WorkloadLine => ({
      id: line.id,
      label: line.label.trim(),
      modelId: line.modelId,
      task: line.task,
      quality: line.quality,
      requestsPerMonth: parseCount(line.requestsPerMonth) ?? 0,
      inputTokens: parseCount(line.inputTokens) ?? 0,
      outputTokens: parseCount(line.outputTokens) ?? 0,
      repeatedPrefixShare: line.repeatedPrefix / 100,
      deferrableShare: line.deferrable / 100,
      alreadyCaching: line.alreadyCaching,
      alreadyBatching: line.alreadyBatching,
    })),
  };
}
