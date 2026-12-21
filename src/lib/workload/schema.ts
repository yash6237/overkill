import { z } from "zod";
import { MODEL_IDS, PROVIDER_IDS, type ProviderId } from "@/lib/catalog";

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;

export const TASK_LABELS: Record<(typeof TASK_TYPES)[number], string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABELS: Record<(typeof QUALITY_REQUIREMENTS)[number], string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const LIMITS = {
  lines: 8,
  labelLength: 60,
  requestsPerMonth: 10_000_000_000,
  inputTokens: 1_000_000,
  outputTokens: 200_000,
} as const;

const share = z.number().min(0).max(1);

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().max(LIMITS.labelLength),
  modelId: z.enum(MODEL_IDS),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.requestsPerMonth),
  inputTokens: z.number().int().min(1).max(LIMITS.inputTokens),
  outputTokens: z.number().int().min(1).max(LIMITS.outputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  /** Share of input tokens that is an identical prefix on every request. */
  repeatedPrefixShare: share,
  /** Share of requests that can wait up to 24 hours. */
  deferrableShare: share,
  /** The user already gets cached-input or batch pricing, so we must not count it as new savings. */
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(LIMITS.lines),
  excludedProviders: z
    .array(z.enum(PROVIDER_IDS as [ProviderId, ...ProviderId[]]))
    .max(PROVIDER_IDS.length),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type Workload = z.infer<typeof workloadSchema>;
