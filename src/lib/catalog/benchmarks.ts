/**
 * Artificial Analysis scores (Intelligence Index v5.1), read from
 * https://artificialanalysis.ai/leaderboards/models on BENCHMARKS_CHECKED_ON.
 *
 * We take each model's "high" reasoning-effort run so models are compared like for like.
 * Where only one setting is published we use that one and record it in `effort`.
 */
export const BENCHMARKS_CHECKED_ON = "2026-12-21";

export interface BenchmarkScores {
  effort: "high" | "max" | "default";
  /** Composite Intelligence Index, 0-100. */
  intelligence: number;
  /** AA-Omniscience accuracy: factual questions answered correctly without context. */
  knowledge: number;
  /** GDP.pdf: work done from real business documents. Our proxy for grounded reading. */
  documents: number;
  /** FrontierCode 2.0. */
  coding: number;
  /** Terminal-Bench 4.1. */
  terminal: number;
  /** AutomationBench-AA: multi-step tool use. */
  automation: number;
}

export const BENCHMARKS: Readonly<Record<string, BenchmarkScores>> = {
  "gpt-6.3-astra": {
    effort: "high",
    intelligence: 57.6,
    knowledge: 0.628,
    documents: 0.458,
    coding: 0.45,
    terminal: 0.641,
    automation: 0.777,
  },
  "gpt-6.2-sol": {
    effort: "high",
    intelligence: 51.1,
    knowledge: 0.614,
    documents: 0.428,
    coding: 0.402,
    terminal: 0.581,
    automation: 0.674,
  },
  "gpt-6.1-terra": {
    effort: "high",
    intelligence: 37.9,
    knowledge: 0.473,
    documents: 0.42,
    coding: 0.375,
    terminal: 0.429,
    automation: 0.603,
  },
  "gpt-6-luna": {
    effort: "high",
    intelligence: 18.8,
    knowledge: 0.39,
    documents: 0.298,
    coding: 0.186,
    terminal: 0.051,
    automation: 0.386,
  },
  "claude-fable-5-2": {
    effort: "high",
    intelligence: 58.1,
    knowledge: 0.772,
    documents: 0.416,
    coding: 0.491,
    terminal: 0.601,
    automation: 0.686,
  },
  "claude-opus-5-5": {
    effort: "high",
    intelligence: 47.6,
    knowledge: 0.648,
    documents: 0.38,
    coding: 0.359,
    terminal: 0.561,
    automation: 0.547,
  },
  "claude-sonnet-5-5": {
    effort: "high",
    intelligence: 37.7,
    knowledge: 0.503,
    documents: 0.348,
    coding: 0.255,
    terminal: 0.439,
    automation: 0.496,
  },
  "claude-haiku-5-5": {
    effort: "high",
    intelligence: 26.3,
    knowledge: 0.318,
    documents: 0.296,
    coding: 0.232,
    terminal: 0.227,
    automation: 0.337,
  },
  "gemini-4-carbon": {
    effort: "high",
    intelligence: 55.1,
    knowledge: 0.583,
    documents: 0.412,
    coding: 0.406,
    terminal: 0.662,
    automation: 0.775,
  },
  "gemini-4-neon": {
    effort: "high",
    intelligence: 56.8,
    knowledge: 0.594,
    documents: 0.42,
    coding: 0.433,
    terminal: 0.636,
    automation: 0.873,
  },
  "gemini-helium": {
    effort: "high",
    intelligence: 49.8,
    knowledge: 0.538,
    documents: 0.364,
    coding: 0.371,
    terminal: 0.581,
    automation: 0.805,
  },
  "gemini-4-hydrogen": {
    effort: "high",
    intelligence: 46.8,
    knowledge: 0.482,
    documents: 0.418,
    coding: 0.363,
    terminal: 0.561,
    automation: 0.786,
  },
  "mistral-large-4": {
    effort: "high",
    intelligence: 24.4,
    knowledge: 0.26,
    documents: 0.322,
    coding: 0.15,
    terminal: 0.247,
    automation: 0.588,
  },
  "mistral-5-flash": {
    effort: "max",
    intelligence: 36.7,
    knowledge: 0.367,
    documents: 0.478,
    coding: 0.249,
    terminal: 0.444,
    automation: 0.793,
  },
  "mistral-5-nano": {
    effort: "max",
    intelligence: 33.3,
    knowledge: 0.197,
    documents: 0.456,
    coding: 0.282,
    terminal: 0.328,
    automation: 0.752,
  },
  "deepseek-flash": {
    effort: "high",
    intelligence: 35.6,
    knowledge: 0.378,
    documents: 0.35,
    coding: 0.269,
    terminal: 0.525,
    automation: 0.744,
  },
  "together/deepseek-v4.1-flash": {
    effort: "high",
    intelligence: 35.6,
    knowledge: 0.378,
    documents: 0.35,
    coding: 0.269,
    terminal: 0.525,
    automation: 0.744,
  },
  "together/kimi-k3.1-pro": {
    effort: "default",
    intelligence: 43.1,
    knowledge: 0.489,
    documents: 0.506,
    coding: 0.255,
    terminal: 0.682,
    automation: 0.732,
  },
  "together/glm-5.3-flash": {
    effort: "max",
    intelligence: 25.9,
    knowledge: 0.282,
    documents: 0.308,
    coding: 0.172,
    terminal: 0.328,
    automation: 0.54,
  },
};
