"use client";

import { useId, useState } from "react";
import type { ImportedModel, MonthlyUsage } from "@/lib/usage-import";
import { formatCount } from "@/lib/format";
import { LIMITS } from "@/lib/workload/constants";
import { parseCount } from "./draft";

type Parser = typeof import("@/lib/usage-import");

interface Pending {
  parser: Parser;
  months: number;
  models: ImportedModel[];
  requests: Record<string, string>;
}

/**
 * Fills the form from a usage CSV. The file is read in the browser and never uploaded.
 * Anthropic's usage data has no request counts, so for those files we ask for them.
 */
export function UsageImport({
  onImport,
}: {
  onImport: (lines: MonthlyUsage[], note: string) => void;
}) {
  const id = useId();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  function finish(
    parser: Parser,
    models: ImportedModel[],
    months: number,
    requests?: Record<string, string>,
  ) {
    const usable = models
      .map((model) =>
        parser.toMonthlyUsage(
          model,
          months,
          requests ? (parseCount(requests[model.fileModel] ?? "") ?? undefined) : undefined,
        ),
      )
      .filter((usage): usage is MonthlyUsage => usage !== null)
      .slice(0, LIMITS.lines);
    if (usable.length === 0) {
      setProblem(
        "None of the models in this file are ones we price yet. Fill in the form instead.",
      );
      return;
    }
    const unknown = models.filter((model) => !model.modelId).map((model) => model.fileModel);
    setPending(null);
    setProblem(null);
    onImport(
      usable,
      unknown.length
        ? `Skipped ${unknown.join(", ")}: we do not have prices for ${unknown.length === 1 ? "it" : "them"}.`
        : "",
    );
  }

  async function read(file: File | undefined) {
    setPending(null);
    setProblem(null);
    if (!file) return;
    const parser = await import("@/lib/usage-import");
    if (file.size > parser.MAX_FILE_BYTES) {
      setProblem("This file is over 5 MB. Export one month, grouped by model.");
      return;
    }
    const result = parser.readUsageCsv(await file.text());
    if (!result.ok) {
      setProblem(result.message);
      return;
    }
    const known = result.models.filter((model) => model.modelId);
    if (known.some((model) => model.requests === null)) {
      setPending({ parser, months: result.months, models: result.models, requests: {} });
      return;
    }
    finish(parser, result.models, result.months);
  }

  return (
    <details className="mt-4 rounded-lg border border-line px-5 py-3">
      <summary className="cursor-pointer py-1 font-semibold">
        Fill this in from a usage file (OpenAI or Anthropic console)
      </summary>
      <div className="pt-2 pb-2">
        <p className="max-w-2xl text-sm text-muted">
          Export usage as CSV, grouped by model, ideally for one month. The file is read in your
          browser and never uploaded.
        </p>
        <label htmlFor={`${id}-file`} className="mt-3 block font-semibold">
          Usage CSV
        </label>
        <input
          id={`${id}-file`}
          type="file"
          accept=".csv,text/csv"
          aria-describedby={`${id}-problem`}
          onChange={(event) => void read(event.target.files?.[0])}
          className="mt-1 block min-h-11 text-sm file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-md file:border-2 file:border-ink file:bg-white file:px-4 file:font-bold"
        />
        <div id={`${id}-problem`} role="alert">
          {problem && <p className="mt-3 font-semibold text-alarm">{problem}</p>}
        </div>

        {pending && (
          <fieldset className="mt-4 grid gap-3">
            <legend className="max-w-2xl font-semibold">
              This file has tokens but no request counts. Roughly how many requests a month?
            </legend>
            {pending.models
              .filter((model) => model.modelId)
              .map((model) => (
                <label
                  key={model.fileModel}
                  className="grid gap-1 sm:grid-cols-[1fr_12rem] sm:items-center sm:gap-4"
                >
                  <span>
                    <span className="font-semibold">{model.fileModel}</span>{" "}
                    <span className="text-sm text-muted">
                      ({formatCount(model.inputTokens / pending.months)} input and{" "}
                      {formatCount(model.outputTokens / pending.months)} output tokens a month)
                    </span>
                  </span>
                  <input
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="e.g. 40k"
                    value={pending.requests[model.fileModel] ?? ""}
                    onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
                    onChange={(event) =>
                      setPending({
                        ...pending,
                        requests: { ...pending.requests, [model.fileModel]: event.target.value },
                      })
                    }
                    className="control tabular-nums"
                  />
                </label>
              ))}
            <div>
              <button
                type="button"
                className="button button-solid"
                onClick={() =>
                  finish(pending.parser, pending.models, pending.months, pending.requests)
                }
              >
                Use these numbers
              </button>
            </div>
          </fieldset>
        )}
      </div>
    </details>
  );
}
