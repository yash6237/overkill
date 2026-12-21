import { BENCHMARKS, type BenchmarkScores } from "./benchmarks";
import type { QualityRequirement, TaskType, Tier } from "./types";

type Metric = Exclude<keyof BenchmarkScores, "effort">;

/** Which public benchmarks stand in for each task. Averaged with equal weight. */
export const TASK_METRICS: Record<TaskType, readonly Metric[]> = {
  chat: ["intelligence", "knowledge"],
  classification: ["documents"],
  summarisation: ["documents", "intelligence"],
  rag: ["documents", "intelligence"],
  code: ["coding", "terminal"],
  agentic: ["automation", "terminal"],
};

/** Share of the best model's score a model needs to enter each tier. */
export const TIER_THRESHOLDS: Record<Exclude<Tier, "light">, number> = {
  frontier: 0.75,
  strong: 0.6,
  capable: 0.4,
};

/**
 * One strong benchmark does not make a frontier model. To be called frontier on any task a model
 * must also be within 80% of the best composite score.
 */
export const FRONTIER_COMPOSITE_GATE = 0.8;

const TIER_ORDER: readonly Tier[] = ["light", "capable", "strong", "frontier"];

/** The lowest tier that satisfies each requirement. Harder tasks get a higher bar. */
export const REQUIRED_TIER: Record<QualityRequirement, Record<TaskType, Tier>> = {
  frontier: {
    chat: "frontier",
    classification: "frontier",
    summarisation: "frontier",
    rag: "frontier",
    code: "frontier",
    agentic: "frontier",
  },
  good_enough: {
    chat: "strong",
    classification: "capable",
    summarisation: "capable",
    rag: "strong",
    code: "strong",
    agentic: "strong",
  },
  cheapest: {
    chat: "capable",
    classification: "light",
    summarisation: "light",
    rag: "capable",
    code: "capable",
    agentic: "capable",
  },
};

const best = Object.values(BENCHMARKS).reduce<Record<Metric, number>>(
  (max, scores) => {
    for (const metric of Object.keys(max) as Metric[]) {
      max[metric] = Math.max(max[metric], scores[metric]);
    }
    return max;
  },
  { intelligence: 0, knowledge: 0, documents: 0, coding: 0, terminal: 0, automation: 0 },
);

/** How a model does on a task relative to the best model in the catalog, or null if unscored. */
export function taskScore(modelId: string, task: TaskType): number | null {
  const scores = BENCHMARKS[modelId];
  if (!scores) return null;
  const metrics = TASK_METRICS[task];
  return metrics.reduce((sum, metric) => sum + scores[metric] / best[metric], 0) / metrics.length;
}

/**
 * Unscored models come back as "light": without current evidence we only suggest them where the
 * lowest bar is acceptable. Models only published at "max" effort drop one tier, because they were
 * scored while spending more output tokens than the models they are compared with.
 */
export function tierFor(modelId: string, task: TaskType): Tier {
  const score = taskScore(modelId, task);
  if (score === null) return "light";
  const tier = tierFromScore(score, BENCHMARKS[modelId].intelligence / best.intelligence);
  return BENCHMARKS[modelId].effort === "max" ? (tierBelow(tier) ?? "light") : tier;
}

function tierFromScore(score: number, composite: number): Tier {
  if (score >= TIER_THRESHOLDS.frontier && composite >= FRONTIER_COMPOSITE_GATE) return "frontier";
  if (score >= TIER_THRESHOLDS.strong) return "strong";
  if (score >= TIER_THRESHOLDS.capable) return "capable";
  return "light";
}

export function isScored(modelId: string): boolean {
  return modelId in BENCHMARKS;
}

export function meetsTier(actual: Tier, required: Tier): boolean {
  return TIER_ORDER.indexOf(actual) >= TIER_ORDER.indexOf(required);
}

export function tierBelow(tier: Tier): Tier | null {
  const index = TIER_ORDER.indexOf(tier);
  return index > 0 ? TIER_ORDER[index - 1] : null;
}
