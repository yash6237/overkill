import {
  PROVIDERS,
  isScored,
  meetsTier,
  tierFor,
  type Model,
  type TaskType,
  type Tier,
} from "@/lib/catalog";
import { formatPercent, formatUsd } from "@/lib/format";
import type { WorkloadLine } from "@/lib/workload/schema";
import type { Candidate } from "./index";
import { cacheHitRate, ratesFor, tokenFactor } from "./cost";
import type { LeverResult } from "./types";

/** All user-facing sentences the engine produces. Templates only: no model writes these. */

const TASK_NOUNS: Record<TaskType, string> = {
  chat: "chat",
  classification: "classification",
  summarisation: "summarisation",
  code: "code generation",
  rag: "RAG",
  agentic: "agentic work",
};

const TIER_RANK: Record<Tier, number> = { light: 0, capable: 1, strong: 2, frontier: 3 };

const switches = (stay: Candidate, chosen: Candidate) => stay.model.id !== chosen.model.id;

const deferNoun = (model: Model) =>
  model.deferred?.kind === "off-peak" ? "off-peak hours" : "the batch API";

export function describeReason(
  line: WorkloadLine,
  requiredTier: Tier,
  stay: Candidate,
  chosen: Candidate,
  currentCost: number,
): string {
  const task = TASK_NOUNS[line.task];
  if (switches(stay, chosen)) {
    const tier = tierFor(chosen.model.id, line.task);
    const fit =
      tier === requiredTier ? "the level you need" : `above the ${requiredTier} level you need`;
    return `${chosen.model.name} rates ${tier} for ${task}, ${fit}, and costs less.`;
  }
  if (currentCost - chosen.final > currentCost * 0.01) {
    return `Keep ${stay.model.name}: no other model that meets your bar is enough cheaper to justify switching, but you can pay less for it.`;
  }
  return `Keep ${stay.model.name} as it is: we found nothing that would make a real difference.`;
}

export function describeLevers(
  line: WorkloadLine,
  currentCost: number,
  stay: Candidate,
  chosen: Candidate,
): LeverResult[] {
  const { model, plan } = chosen;
  const lever = (
    name: LeverResult["lever"],
    saving: number,
    applied: string,
    skipped: string,
  ): LeverResult => {
    const isApplied = saving > 0.005;
    return {
      lever: name,
      saving,
      applied: isApplied,
      detail: isApplied ? applied : skipped,
    };
  };

  return [
    lever(
      "downgrade",
      currentCost - chosen.afterModel,
      `Move from ${stay.model.name} to ${model.name}.`,
      `${stay.model.name} is already the right choice for this line.`,
    ),
    lever(
      "batch",
      chosen.afterModel - chosen.afterBatch,
      `Send the ${formatPercent(line.deferrableShare)} that can wait through ${deferNoun(model)} at ${formatPercent(1 - (model.deferred?.priceMultiplier ?? 1))} off.`,
      whyNoBatch(line, model),
    ),
    lever(
      "caching",
      chosen.afterBatch - chosen.afterCaching,
      `Cache the ${formatPercent(line.repeatedPrefixShare)} of input that repeats.`,
      whyNoCaching(line, chosen, stay.model),
    ),
    lever(
      "routing",
      chosen.afterCaching - chosen.final,
      `Route the easiest ${formatPercent(plan.route?.share ?? 0)} of live requests to ${plan.route?.model.name}.`,
      whyNoRouting(line),
    ),
  ];
}

function whyNoBatch(line: WorkloadLine, model: Model): string {
  if (line.alreadyBatching) return "Already in your bill, so not counted again.";
  if (line.deferrableShare === 0) return "You said none of this traffic can wait.";
  if (!model.deferred)
    return `${PROVIDERS[model.provider].name} has no batch discount on this model.`;
  return "Caching saves more here, and the two discounts do not combine on this provider.";
}

function whyNoCaching(line: WorkloadLine, chosen: Candidate, measuredOn: Model): string {
  const { model } = chosen;
  if (line.alreadyCaching) return "Already in your bill, so not counted again.";
  if (line.repeatedPrefixShare === 0) return "You said no part of the prompt repeats.";
  if (!model.cache) return `${model.name} has no cached-input price.`;
  const prefix = line.inputTokens * line.repeatedPrefixShare * tokenFactor(measuredOn, model);
  if (prefix < model.cache.minPrefixTokens) {
    return `Your repeated prefix is about ${Math.round(prefix).toLocaleString("en-US")} tokens. ${model.name} only caches from ${model.cache.minPrefixTokens.toLocaleString("en-US")}.`;
  }
  if (chosen.plan.defer && line.deferrableShare === 1) {
    return "Everything here goes through batch, and the two discounts do not combine on this provider.";
  }
  return "Requests arrive too far apart: the cache would usually expire before the next one.";
}

function whyNoRouting(line: WorkloadLine): string {
  if (line.quality === "frontier") return "Skipped: you asked for every request to stay frontier.";
  if (line.quality === "cheapest")
    return "Skipped: this line is already on the lowest acceptable tier.";
  if (line.task === "classification") {
    return "Skipped: these requests are equally easy, so one small model fits all of them.";
  }
  return "The saving would be too small to justify running a router.";
}

export function describeTradeOff(
  line: WorkloadLine,
  stay: Candidate,
  chosen: Candidate,
  option: Candidate,
): string {
  const parts: string[] = [];
  const optionTier = tierFor(option.model.id, line.task);

  if (option.model.id === stay.model.id) {
    parts.push("No migration work.");
  } else {
    if (option.model.id !== chosen.model.id) {
      const extra = option.final - chosen.final;
      parts.push(
        Math.abs(extra) < Math.max(1, chosen.final * 0.02)
          ? "About the same price as the recommendation."
          : extra > 0
            ? `${formatUsd(extra)}/mo more than the recommendation.`
            : `${formatUsd(-extra)}/mo cheaper, but too close to justify the move.`,
      );
      const gap = TIER_RANK[optionTier] - TIER_RANK[tierFor(chosen.model.id, line.task)];
      if (gap > 0) parts.push(`Buys you ${optionTier} quality.`);
    }
    parts.push(
      option.model.provider === stay.model.provider
        ? "Same provider, so only the model name changes."
        : `New provider: ${PROVIDERS[option.model.provider].name}. Budget time for evals and a contract.`,
    );
  }
  if (option.model.caveat) parts.push(option.model.caveat);
  return parts.join(" ");
}

export function describeNotes(
  line: WorkloadLine,
  requiredTier: Tier,
  stay: Candidate,
  chosen: Candidate,
): string[] {
  const notes: string[] = [];
  const current = stay.model;
  const currentTier = tierFor(current.id, line.task);

  if (isScored(current.id) && !meetsTier(currentTier, requiredTier)) {
    notes.push(
      `By our table ${current.name} is ${currentTier} tier for this task, below the ${requiredTier} bar you set. We only look for cheaper options here, not better ones.`,
    );
  }

  if (current.cache?.automatic && line.repeatedPrefixShare > 0 && !line.alreadyCaching) {
    notes.push(
      `${PROVIDERS[current.provider].name} caches repeated prefixes automatically. If your usage page already shows cached tokens, tick "already caching", because part of this saving is in your bill today.`,
    );
  }
  if (tokenFactor(current, chosen.model) !== 1) {
    notes.push(
      "Newer Claude models count about 30% more tokens for the same text. That is already included in these numbers.",
    );
  }
  if (ratesFor(current, line.inputTokens) !== current.rates) {
    notes.push(`${current.name} charges a higher rate for prompts this long. We used that rate.`);
  }
  if (
    current.cache &&
    line.repeatedPrefixShare > 0 &&
    cacheHitRate(line.requestsPerMonth, current.cache.ttlMinutes) < 0.5
  ) {
    notes.push("At this volume most requests would miss the cache, so caching savings are small.");
  }
  return notes;
}
