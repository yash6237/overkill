/** Kept apart from the Zod schemas so the browser can use these without downloading Zod. */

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

export const MIN_DESCRIPTION_LENGTH = 15;
export const MAX_DESCRIPTION_LENGTH = 2_000;
