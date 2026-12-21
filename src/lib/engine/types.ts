import type { Tier } from "@/lib/catalog";
import type { WorkloadLine } from "@/lib/workload/schema";

/** In the order they are applied. */
export const LEVERS = ["downgrade", "batch", "caching", "routing"] as const;
export type Lever = (typeof LEVERS)[number];

export type LeverSavings = Record<Lever, number>;

export interface LeverResult {
  lever: Lever;
  /** USD per month saved after every earlier lever has been applied. */
  saving: number;
  applied: boolean;
  /** What to do, or why this lever does not help. */
  detail: string;
}

export interface ModelOption {
  modelId: string;
  tier: Tier;
  scored: boolean;
  /** USD per month with every applicable lever on this model. */
  monthlyCost: number;
  isCurrent: boolean;
  isRecommended: boolean;
  tradeOff: string;
}

export interface LineResult {
  line: WorkloadLine;
  currentCost: number;
  optimisedCost: number;
  savings: number;
  recommendedModelId: string;
  requiredTier: Tier;
  currentTier: Tier;
  levers: LeverResult[];
  options: ModelOption[];
  reason: string;
  /**
   * How many times more output tokens the recommended model could emit before switching stops
   * paying off. Null when the model does not change.
   */
  breakEvenOutputMultiple: number | null;
  notes: string[];
}

export type Verdict = "high" | "moderate" | "efficient";

export interface Report {
  pricesCheckedOn: string;
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  /** Additional monthly saving from Meterline's 20%, on top of the optimised bill. */
  meterlineMonthly: number;
  leverSavings: LeverSavings;
  verdict: Verdict;
  lines: LineResult[];
}
