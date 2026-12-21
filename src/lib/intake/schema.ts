import { z } from "zod";
import { MODEL_IDS } from "@/lib/catalog";
import {
  LIMITS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  workloadLineSchema,
  type WorkloadLine,
} from "@/lib/workload/schema";

export const MAX_DESCRIPTION_LENGTH = 2_000;
export const MIN_DESCRIPTION_LENGTH = 15;

/** The fields a user can check, named as in WorkloadLine. */
export const INTAKE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "task",
  "quality",
  "repeatedPrefixShare",
  "deferrableShare",
] as const;
export type IntakeField = (typeof INTAKE_FIELDS)[number];

const NUMERIC_FIELDS: readonly IntakeField[] = [
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "repeatedPrefixShare",
  "deferrableShare",
];

/**
 * What the model must return. Ranges are left out because constrained decoding does not enforce
 * them; `parseIntake` checks them afterwards against the same schema the form uses.
 */
export const intakeOutputSchema = z.object({
  isWorkload: z.boolean(),
  lines: z.array(
    z.object({
      label: z.string(),
      modelId: z.enum(MODEL_IDS),
      requestsPerMonth: z.number(),
      inputTokens: z.number(),
      outputTokens: z.number(),
      task: z.enum(TASK_TYPES),
      quality: z.enum(QUALITY_REQUIREMENTS),
      repeatedPrefixShare: z.number(),
      deferrableShare: z.number(),
      inferred: z.array(z.enum(INTAKE_FIELDS)),
    }),
  ),
});

export interface IntakeLine {
  line: WorkloadLine;
  /** Fields the model guessed. The form highlights these for review. */
  inferred: IntakeField[];
}

export type IntakeParseResult =
  { ok: true; lines: IntakeLine[] } | { ok: false; reason: "invalid" | "not_a_workload" };

/** Turns untrusted model output into workload lines, or rejects all of it. */
export function parseIntake(output: unknown, description: string): IntakeParseResult {
  const parsed = intakeOutputSchema.safeParse(output);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  if (!parsed.data.isWorkload) return { ok: false, reason: "not_a_workload" };
  if (parsed.data.lines.length === 0 || parsed.data.lines.length > LIMITS.lines) {
    return { ok: false, reason: "invalid" };
  }

  const lines: IntakeLine[] = [];
  for (const [index, { inferred, ...raw }] of parsed.data.lines.entries()) {
    const line = workloadLineSchema.safeParse({
      ...raw,
      id: `intake-${index + 1}`,
      label: raw.label.trim().slice(0, LIMITS.labelLength),
      requestsPerMonth: Math.round(raw.requestsPerMonth),
      inputTokens: Math.round(raw.inputTokens),
      outputTokens: Math.round(raw.outputTokens),
      alreadyCaching: false,
      alreadyBatching: false,
    });
    if (!line.success) return { ok: false, reason: "invalid" };
    lines.push({ line: line.data, inferred: auditInferred(inferred, description) });
  }
  return { ok: true, lines };
}

/** "GPT-4o" and "Claude Sonnet 4.6" contain digits but say nothing about volume. */
const MODEL_NAMES =
  /\b(gpt|claude|gemini|llama|mistral|ministral|deepseek|qwen|kimi|glm|grok|opus|sonnet|haiku|fable)([\s-]+(opus|sonnet|haiku|fable|flash|pro|large|medium|small|mini|oss|version))*[\s-]*v?\d[\w.]*/gi;

const NUMBERS =
  /\d|\b(half|quarter|third|all|none|every|everything|hundred|thousand|million|billion|dozen)\b/i;

/**
 * The model reports which values it guessed, but we do not take its word for it: if the text has no
 * digits or number words, no numeric field can have been stated.
 */
function auditInferred(claimed: readonly IntakeField[], description: string): IntakeField[] {
  const mentionsNumbers = NUMBERS.test(description.replace(MODEL_NAMES, " "));
  const inferred = new Set(claimed);
  if (!mentionsNumbers) NUMERIC_FIELDS.forEach((field) => inferred.add(field));
  return INTAKE_FIELDS.filter((field) => inferred.has(field));
}
