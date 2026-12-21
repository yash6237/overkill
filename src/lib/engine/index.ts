import {
  MODELS,
  PRICES_CHECKED_ON,
  REQUIRED_TIER,
  getModel,
  isScored,
  meetsTier,
  tierBelow,
  tierFor,
  type Model,
  type Tier,
} from "@/lib/catalog";
import type { Workload, WorkloadLine } from "@/lib/workload/schema";
import {
  EASY_REQUEST_SHARE,
  EFFICIENT_SHARE,
  HIGH_SAVINGS_USD,
  LOW_SAVINGS_USD,
  METERLINE_DISCOUNT,
  MIN_ROUTING_SAVING,
  MIN_SWITCH_SAVING,
  SAME_PROVIDER_MARGIN,
} from "./assumptions";
import { planCost, tokenFactor, type Plan } from "./cost";
import { describeLevers, describeNotes, describeReason, describeTradeOff } from "./explain";
import type { LeverSavings, LineResult, ModelOption, Report, Verdict } from "./types";

export * from "./types";

const OPTIONS_SHOWN = 3;

/** One model, with every lever that helps on it, and the running cost after each lever. */
export interface Candidate {
  model: Model;
  plan: Plan;
  /** Cost after the model change, then after batch, caching and routing. */
  afterModel: number;
  afterBatch: number;
  afterCaching: number;
  final: number;
}

/**
 * Levers are applied in a fixed order: model, batch, caching, routing.
 *
 * Each saving is the drop in the whole line's cost when that lever is added to a plan that already
 * contains the earlier ones. The savings therefore always add up to exactly
 * `currentCost - optimisedCost`, so nothing can be counted twice.
 */
export function analyseWorkload(workload: Workload): Report {
  const excluded = new Set(workload.excludedProviders);
  const lines = workload.lines.map((line) => analyseLine(line, excluded));

  const currentMonthly = sum(lines.map((line) => line.currentCost));
  const optimisedMonthly = sum(lines.map((line) => line.optimisedCost));
  const monthlySavings = currentMonthly - optimisedMonthly;

  const leverSavings: LeverSavings = { downgrade: 0, batch: 0, caching: 0, routing: 0 };
  for (const { lever, saving } of lines.flatMap((line) => line.levers)) {
    leverSavings[lever] += saving;
  }

  return {
    pricesCheckedOn: PRICES_CHECKED_ON,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    meterlineMonthly: optimisedMonthly * METERLINE_DISCOUNT,
    leverSavings,
    verdict: verdictFor(monthlySavings, currentMonthly),
    lines,
  };
}

export function verdictFor(monthlySavings: number, currentMonthly: number): Verdict {
  if (monthlySavings > HIGH_SAVINGS_USD) return "high";
  const share = currentMonthly > 0 ? monthlySavings / currentMonthly : 0;
  return monthlySavings < LOW_SAVINGS_USD || share <= EFFICIENT_SHARE ? "efficient" : "moderate";
}

export function analyseLine(
  line: WorkloadLine,
  excluded: ReadonlySet<string> = new Set(),
): LineResult {
  const current = getModel(line.modelId);
  const requiredTier = REQUIRED_TIER[line.quality][line.task];
  const allowed = MODELS.filter(
    (model) => !model.legacy && !excluded.has(model.provider) && fits(line, current, model),
  );

  const currentCost = planCost(line, startingPlan(line, current), current);
  const stay = optimiseOn(current, line, current, allowed, requiredTier);
  const alternatives = allowed
    .filter((model) => model.id !== current.id)
    .filter((model) => meetsTier(tierFor(model.id, line.task), requiredTier))
    .map((model) => optimiseOn(model, line, current, allowed, requiredTier))
    .sort((a, b) => a.final - b.final);

  // A model that only wins once other levers are stacked on it is not a downgrade.
  const cheaper = alternatives.filter((candidate) => candidate.afterModel < currentCost);
  const chosen = choose(stay, cheaper);
  const levers = describeLevers(line, currentCost, stay, chosen);

  return {
    line,
    currentCost,
    optimisedCost: chosen.final,
    savings: currentCost - chosen.final,
    recommendedModelId: chosen.model.id,
    requiredTier,
    currentTier: tierFor(current.id, line.task),
    levers,
    options: buildOptions(line, stay, chosen, alternatives),
    reason: describeReason(line, requiredTier, stay, chosen, currentCost),
    breakEvenOutputMultiple: breakEvenOutputMultiple(line, stay, chosen),
    notes: describeNotes(line, requiredTier, stay, chosen),
  };
}

function startingPlan(line: WorkloadLine, model: Model): Plan {
  return { model, defer: line.alreadyBatching, cache: line.alreadyCaching, route: null };
}

function fits(line: WorkloadLine, measuredOn: Model, model: Model): boolean {
  const tokens = (line.inputTokens + line.outputTokens) * tokenFactor(measuredOn, model);
  return tokens <= model.contextWindow;
}

/** Finds the cheapest combination of levers on one model. */
function optimiseOn(
  model: Model,
  line: WorkloadLine,
  measuredOn: Model,
  allowed: readonly Model[],
  requiredTier: Tier,
): Candidate {
  const cost = (plan: Plan) => planCost(line, plan, measuredOn);
  const base = startingPlan(line, model);
  const afterModel = cost(base);

  // Where batch and cache discounts do not stack, a long shared prefix can make caching the better
  // of the two, so compare both paths instead of assuming batch always wins.
  const paths = (base.defer ? [true] : [true, false]).map((defer) => {
    const deferred = cheapest(cost, base, { ...base, defer });
    const cached = cheapest(cost, deferred, { ...deferred, cache: true });
    return { deferred, cached, cost: cost(cached) };
  });
  const path = paths.reduce((best, next) => (next.cost < best.cost ? next : best));

  const routed = addRouting(path.cached, line, measuredOn, allowed, requiredTier);

  return {
    model,
    plan: routed,
    afterModel,
    afterBatch: cost(path.deferred),
    afterCaching: path.cost,
    final: cost(routed),
  };
}

function cheapest(cost: (plan: Plan) => number, a: Plan, b: Plan): Plan {
  return cost(b) < cost(a) ? b : a;
}

/**
 * Routing sends some requests one tier below the bar, so it is only offered when the user said
 * "good enough is fine". On "must stay frontier" it would break the promise, and on "cheapest that
 * works" the bar is already as low as it goes.
 */
function addRouting(
  plan: Plan,
  line: WorkloadLine,
  measuredOn: Model,
  allowed: readonly Model[],
  requiredTier: Tier,
): Plan {
  const share = EASY_REQUEST_SHARE[line.task];
  const lowerTier = tierBelow(requiredTier);
  if (line.quality !== "good_enough" || share === 0 || lowerTier === null) return plan;

  const unrouted = planCost(line, plan, measuredOn);
  let best = plan;
  let bestCost = unrouted * (1 - MIN_ROUTING_SAVING);
  for (const model of allowed) {
    if (model.id === plan.model.id || !meetsTier(tierFor(model.id, line.task), lowerTier)) continue;
    const routed: Plan = { ...plan, route: { model, share } };
    const cost = planCost(line, routed, measuredOn);
    if (cost < bestCost) {
      best = routed;
      bestCost = cost;
    }
  }
  return best;
}

/** Picks a model, preferring to change as little as possible when the money is close. */
function choose(stay: Candidate, cheaperByCost: readonly Candidate[]): Candidate {
  const [cheapestOverall] = cheaperByCost;
  if (!cheapestOverall) return stay;

  const sameProvider = cheaperByCost.find(
    (candidate) => candidate.model.provider === stay.model.provider,
  );
  const pick =
    sameProvider && sameProvider.final <= cheapestOverall.final * (1 + SAME_PROVIDER_MARGIN)
      ? sameProvider
      : cheapestOverall;

  return pick.final <= stay.final * (1 - MIN_SWITCH_SAVING) ? pick : stay;
}

/** The recommendation, then the cheapest qualifying model from other providers. */
function buildOptions(
  line: WorkloadLine,
  stay: Candidate,
  chosen: Candidate,
  alternatives: readonly Candidate[],
): ModelOption[] {
  const picks: Candidate[] = [chosen];
  const weightsOf = ({ model }: Candidate) => model.weights ?? model.id;
  const add = (allow: (candidate: Candidate) => boolean) => {
    for (const candidate of alternatives) {
      if (picks.length === OPTIONS_SHOWN) return;
      const isNew = picks.every((pick) => weightsOf(pick) !== weightsOf(candidate));
      if (isNew && allow(candidate)) picks.push(candidate);
    }
  };
  add((candidate) => picks.every((pick) => pick.model.provider !== candidate.model.provider));
  add(() => true);

  return picks.map((candidate) => ({
    modelId: candidate.model.id,
    tier: tierFor(candidate.model.id, line.task),
    scored: isScored(candidate.model.id),
    monthlyCost: candidate.final,
    isCurrent: candidate.model.id === stay.model.id,
    isRecommended: candidate.model.id === chosen.model.id,
    tradeOff: describeTradeOff(line, stay, chosen, candidate),
  }));
}

/** Plan cost is linear in output tokens, so two points give the exact break-even. */
function breakEvenOutputMultiple(
  line: WorkloadLine,
  stay: Candidate,
  chosen: Candidate,
): number | null {
  if (chosen.model.id === stay.model.id) return null;
  const doubled = { ...line, outputTokens: line.outputTokens * 2 };
  const perMultiple = planCost(doubled, chosen.plan, stay.model) - chosen.final;
  return 1 + (stay.final - chosen.final) / perMultiple;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
