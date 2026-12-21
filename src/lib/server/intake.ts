import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { findModel, type Model } from "@/lib/catalog";
import { INTAKE_SYSTEM_PROMPT, intakeUserMessage } from "@/lib/intake/prompt";
import { intakeOutputSchema, parseIntake, type IntakeLine } from "@/lib/intake/schema";
import { env } from "./env";
import { reserveSpend, settleSpend } from "./llm-budget";

const MAX_OUTPUT_TOKENS = 4_000;
const TIMEOUT_MS = 15_000;
/** Room for the output schema and message framing the API adds to the prompt. */
const OVERHEAD_TOKENS = 4_000;

export type IntakeFailure =
  "disabled" | "budget" | "timeout" | "error" | "invalid" | "not_a_workload";
export type IntakeResult = { ok: true; lines: IntakeLine[] } | { ok: false; reason: IntakeFailure };

export interface ModelReply {
  output: unknown;
  inputTokens: number;
  outputTokens: number;
}
export type CallModel = (model: string, description: string) => Promise<ModelReply>;

/** Thrown when the API turned the request away, which means nothing was billed. */
export class NotBilledError extends Error {
  override name = "NotBilledError";
}
export class IntakeTimeoutError extends Error {
  override name = "IntakeTimeoutError";
}

/** Never throws for a model problem: the caller falls back to the manual form. */
export async function runIntake(
  description: string,
  callModel: CallModel = callClaude,
): Promise<IntakeResult> {
  const model = findModel(env.intakeModel);
  if (!env.anthropicApiKey || !model) return { ok: false, reason: "disabled" };

  const startedAt = new Date();
  const reserved = maxCost(model, description);
  if (!(await reserveSpend(reserved, startedAt))) return { ok: false, reason: "budget" };

  try {
    const reply = await callModel(model.id, description);
    await settleSpend(reserved, costOf(model, reply.inputTokens, reply.outputTokens), startedAt);
    return parseIntake(reply.output, description);
  } catch (error) {
    if (error instanceof NotBilledError) await settleSpend(reserved, 0, startedAt);
    // Any other failure may have been billed, so the reservation stays spent.
    console.error("intake failed:", error instanceof Error ? error.message : error);
    return { ok: false, reason: error instanceof IntakeTimeoutError ? "timeout" : "error" };
  }
}

function costOf(model: Model, inputTokens: number, outputTokens: number): number {
  return (inputTokens * model.rates.input + outputTokens * model.rates.output) / 1_000_000;
}

/** A token is never shorter than one byte, so byte length is a safe upper bound on input tokens. */
function maxCost(model: Model, description: string): number {
  const inputTokens =
    Buffer.byteLength(INTAKE_SYSTEM_PROMPT) +
    Buffer.byteLength(intakeUserMessage(description)) +
    OVERHEAD_TOKENS;
  return costOf(model, inputTokens, MAX_OUTPUT_TOKENS);
}

async function callClaude(model: string, description: string): Promise<ModelReply> {
  // One attempt only: a silent SDK retry would be spend we had not reserved.
  const client = new Anthropic({
    apiKey: env.anthropicApiKey,
    maxRetries: 0,
    timeout: TIMEOUT_MS,
  });
  try {
    const message = await client.messages.create({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: INTAKE_SYSTEM_PROMPT,
      messages: [{ role: "user", content: intakeUserMessage(description) }],
      output_config: { effort: "low", format: zodOutputFormat(intakeOutputSchema) },
    });
    return {
      output: message.stop_reason === "end_turn" ? readJson(message) : null,
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
    };
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      throw new IntakeTimeoutError("Claude API timed out");
    }
    if (error instanceof Anthropic.RateLimitError) throw new NotBilledError("rate limited");
    if (error instanceof Anthropic.APIError && error.status !== undefined) {
      throw new NotBilledError(`Claude API returned ${error.status}`);
    }
    throw error;
  }
}

/** Returns null for anything that is not JSON. `parseIntake` then rejects it. */
function readJson(message: Anthropic.Message): unknown {
  const text = message.content.find((block) => block.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
