import { MODELS } from "@/lib/catalog/models";
import { parseCsv } from "./csv";

/**
 * Reads a usage CSV exported from the OpenAI or Anthropic console, in the browser.
 *
 * Neither console documents its CSV headers, so columns are found by name from a list of aliases.
 * The aliases cover the field names of both providers' usage APIs, which the exports follow.
 * Everything here is deterministic: the file never leaves the visitor's browser.
 */

export const MAX_FILE_BYTES = 5_000_000;
const MAX_ROWS = 200_000;
const DAYS_PER_MONTH = 30.4375;

type Column =
  | "model"
  | "requests"
  | "input"
  | "uncachedInput"
  | "cacheRead"
  | "cacheWrite"
  | "output"
  | "date"
  | "batch";

const ALIASES: Record<Column, readonly string[]> = {
  model: ["model", "model_name", "model_id", "model_version", "snapshot_id", "model_snapshot"],
  requests: [
    "num_model_requests",
    "n_requests",
    "requests",
    "request_count",
    "num_requests",
    "number_of_requests",
    "api_requests",
  ],
  input: ["input_tokens", "prompt_tokens", "n_context_tokens_total", "context_tokens"],
  uncachedInput: ["uncached_input_tokens", "input_tokens_uncached", "input_uncached_tokens"],
  cacheRead: [
    "input_cached_tokens",
    "cached_input_tokens",
    "cached_tokens",
    "cache_read_input_tokens",
    "cache_read_tokens",
    "n_cached_context_tokens_total",
  ],
  // Anthropic can split cache writes by lifetime, so every column starting with this is summed.
  cacheWrite: ["cache_creation", "cache_write", "cache_creation_input_tokens"],
  output: ["output_tokens", "completion_tokens", "n_generated_tokens_total", "generated_tokens"],
  date: [
    "date",
    "day",
    "usage_date",
    "usage_date_utc",
    "start_time",
    "starting_at",
    "bucket_start",
    "timestamp",
    "start_time_iso",
  ],
  batch: ["batch", "is_batch", "service_tier"],
};

export interface ImportedModel {
  /** The model as written in the file. */
  fileModel: string;
  /** Our catalog id, or null when we do not price this model. */
  modelId: string | null;
  /** Null when the file has no request counts (Anthropic's usage data does not). */
  requests: number | null;
  /** All input tokens, cached or not. */
  inputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  /** Requests (or, without request counts, input tokens) that went through a batch API. */
  batchShare: number;
}

export type ImportResult =
  | {
      ok: true;
      models: ImportedModel[];
      /** How many months the file covers, from its dates. 1 when it has none. */
      months: number;
      hasDates: boolean;
      skippedRows: number;
    }
  | { ok: false; message: string };

const header = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

/** "gpt-4o-2024-08-06", "Claude Sonnet 4.6" and "anthropic/claude-sonnet-4-6" all become comparable. */
export function normaliseModelName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^(models|openai|anthropic|google|mistralai|deepseek)\//, "")
    .replace(/[\s._:]+/g, "-")
    .replace(/-(\d{8}|\d{4}-\d{2}-\d{2})$/, "")
    .replace(/-(latest|preview)$/, "");
}

const CATALOG = new Map<string, string>();
for (const model of MODELS) {
  CATALOG.set(normaliseModelName(model.id), model.id);
  if (!CATALOG.has(normaliseModelName(model.name))) {
    CATALOG.set(normaliseModelName(model.name), model.id);
  }
}

export function matchModel(fileModel: string): string | null {
  return CATALOG.get(normaliseModelName(fileModel)) ?? null;
}

function toNumber(cell: string | undefined): number {
  if (!cell) return 0;
  const value = Number(cell.replace(/[,\s$]/g, ""));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function toTime(cell: string | undefined): number | null {
  if (!cell?.trim()) return null;
  const text = cell.trim();
  if (/^\d{9,13}$/.test(text)) {
    const value = Number(text);
    return value < 1e12 ? value * 1000 : value; // Unix seconds or milliseconds.
  }
  const time = Date.parse(text);
  return Number.isNaN(time) ? null : time;
}

const isBatch = (cell: string | undefined) => /^(true|1|yes|batch)$/i.test((cell ?? "").trim());

export function readUsageCsv(text: string): ImportResult {
  const rows = parseCsv(text, MAX_ROWS);
  if (rows.length < 2) return { ok: false, message: "This file has no usage rows." };
  if (rows.length > MAX_ROWS) {
    return { ok: false, message: "This file is too long. Export one month at a time." };
  }

  const names = rows[0].map(header);
  const find = (column: Column) => names.findIndex((name) => ALIASES[column].includes(name));
  const index = {
    model: find("model"),
    requests: find("requests"),
    input: find("input"),
    uncachedInput: find("uncachedInput"),
    cacheRead: find("cacheRead"),
    output: find("output"),
    date: find("date"),
    batch: find("batch"),
  };
  const cacheWrites = names.flatMap((name, position) =>
    ALIASES.cacheWrite.some((alias) => name.startsWith(alias)) ? [position] : [],
  );

  if (index.model < 0) {
    return {
      ok: false,
      message: "We could not find a model column. Export usage grouped by model, then try again.",
    };
  }
  if (index.output < 0 || (index.input < 0 && index.uncachedInput < 0)) {
    return { ok: false, message: "We could not find input and output token columns." };
  }

  // OpenAI counts cached tokens inside input_tokens. Anthropic reports uncached input, cache reads
  // and cache writes as separate columns that have to be added up.
  const separateCacheColumns = index.uncachedInput >= 0 || cacheWrites.length > 0;
  const inputIndex = index.uncachedInput >= 0 ? index.uncachedInput : index.input;

  interface Totals {
    requests: number;
    batchRequests: number;
    input: number;
    batchInput: number;
    cacheRead: number;
    output: number;
  }
  const totals = new Map<string, Totals>();
  let first = Infinity;
  let last = -Infinity;
  let skippedRows = 0;

  for (const row of rows.slice(1)) {
    const fileModel = row[index.model]?.trim();
    if (!fileModel) {
      skippedRows++;
      continue;
    }
    const cacheRead = toNumber(row[index.cacheRead]);
    const input =
      toNumber(row[inputIndex]) +
      (separateCacheColumns
        ? cacheRead + cacheWrites.reduce((sum, position) => sum + toNumber(row[position]), 0)
        : 0);
    const requests = toNumber(row[index.requests]);
    const batch = isBatch(row[index.batch]);

    const entry = totals.get(fileModel) ?? {
      requests: 0,
      batchRequests: 0,
      input: 0,
      batchInput: 0,
      cacheRead: 0,
      output: 0,
    };
    entry.requests += requests;
    entry.batchRequests += batch ? requests : 0;
    entry.input += input;
    entry.batchInput += batch ? input : 0;
    entry.cacheRead += cacheRead;
    entry.output += toNumber(row[index.output]);
    totals.set(fileModel, entry);

    const time = toTime(row[index.date]);
    if (time !== null) {
      first = Math.min(first, time);
      last = Math.max(last, time);
    }
  }

  const hasRequests = index.requests >= 0;
  const models = [...totals.entries()]
    .filter(([, entry]) => entry.input + entry.output > 0)
    .map(([fileModel, entry]): ImportedModel => ({
      fileModel,
      modelId: matchModel(fileModel),
      requests: hasRequests && entry.requests > 0 ? entry.requests : null,
      inputTokens: entry.input,
      cacheReadTokens: Math.min(entry.cacheRead, entry.input),
      outputTokens: entry.output,
      batchShare:
        hasRequests && entry.requests > 0
          ? entry.batchRequests / entry.requests
          : entry.input > 0
            ? entry.batchInput / entry.input
            : 0,
    }))
    .sort((a, b) => b.inputTokens + b.outputTokens - (a.inputTokens + a.outputTokens));

  if (models.length === 0) return { ok: false, message: "This file has no token usage in it." };

  const hasDates = Number.isFinite(first);
  // Daily rows: the last day counts too, so a single day of data is one day, not zero.
  const days = hasDates ? (last - first) / 86_400_000 + 1 : DAYS_PER_MONTH;
  return {
    ok: true,
    models,
    months: Math.max(days / DAYS_PER_MONTH, 1 / DAYS_PER_MONTH),
    hasDates,
    skippedRows,
  };
}

export interface MonthlyUsage {
  modelId: string;
  fileModel: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  /** Share of input that was read from the cache: the floor for the repeated prefix. */
  cachedShare: number;
  batchShare: number;
}

/**
 * Per-request averages for one model. `requestsPerMonth` must come from the user when the file
 * has no request counts.
 */
export function toMonthlyUsage(
  model: ImportedModel,
  months: number,
  requestsPerMonth = model.requests === null ? null : model.requests / months,
): MonthlyUsage | null {
  if (!model.modelId || !requestsPerMonth || requestsPerMonth < 1) return null;
  const requests = requestsPerMonth * months;
  return {
    modelId: model.modelId,
    fileModel: model.fileModel,
    requestsPerMonth: Math.round(requestsPerMonth),
    inputTokens: Math.max(1, Math.round(model.inputTokens / requests)),
    outputTokens: Math.max(1, Math.round(model.outputTokens / requests)),
    cachedShare: model.inputTokens > 0 ? model.cacheReadTokens / model.inputTokens : 0,
    batchShare: model.batchShare,
  };
}
