"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MODELS, PROVIDERS, PROVIDER_IDS, getModel } from "@/lib/catalog";
import { analyseWorkload } from "@/lib/engine";
import { formatUsd } from "@/lib/format";
import { prefillHash } from "@/lib/prefill";
import { LIMITS, TASK_LABELS, TASK_TYPES } from "@/lib/workload/constants";
import type { TaskType } from "@/lib/catalog";
import { parseCount } from "@/components/tool/draft";

/**
 * A one-workload version of the tool for blogs. It works out the cheaper-model saving only, with no
 * caching or batching, so its number is never bigger than what the full report will show.
 * Nothing is sent anywhere: the calculation runs in the reader's browser.
 */
export function EmbedCalculator({ siteUrl }: { siteUrl: string }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [modelId, setModelId] = useState("gpt-6.2-sol");
  const [task, setTask] = useState<TaskType>("chat");
  const [requests, setRequests] = useState("50k");
  const [input, setInput] = useState("2,000");
  const [output, setOutput] = useState("300");

  // Tell the page around the iframe how tall we are, so it never shows a scrollbar.
  useEffect(() => {
    const element = root.current;
    if (!element || window.parent === window) return;
    const observer = new ResizeObserver(() =>
      window.parent.postMessage(
        { type: "overkill:height", height: Math.ceil(element.getBoundingClientRect().height) },
        "*",
      ),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const numbers = {
    requestsPerMonth: parseCount(requests),
    inputTokens: parseCount(input),
    outputTokens: parseCount(output),
  };
  const valid =
    numbers.requestsPerMonth !== null &&
    numbers.inputTokens !== null &&
    numbers.outputTokens !== null &&
    numbers.requestsPerMonth >= 1 &&
    numbers.inputTokens >= 1 &&
    numbers.outputTokens >= 1 &&
    numbers.requestsPerMonth <= LIMITS.requestsPerMonth &&
    numbers.inputTokens <= LIMITS.inputTokens &&
    numbers.outputTokens <= LIMITS.outputTokens;

  const report = valid
    ? analyseWorkload({
        excludedProviders: [],
        lines: [
          {
            id: "embed",
            label: "",
            modelId,
            task,
            quality: "good_enough",
            requestsPerMonth: numbers.requestsPerMonth!,
            inputTokens: numbers.inputTokens!,
            outputTokens: numbers.outputTokens!,
            repeatedPrefixShare: 0,
            deferrableShare: 0,
            alreadyCaching: false,
            alreadyBatching: false,
          },
        ],
      })
    : null;
  const line = report?.lines[0];
  const saving = line ? (line.levers.find((lever) => lever.lever === "downgrade")?.saving ?? 0) : 0;
  const link =
    siteUrl +
    "/" +
    (valid
      ? prefillHash({
          modelId,
          task,
          requestsPerMonth: numbers.requestsPerMonth!,
          inputTokens: numbers.inputTokens!,
          outputTokens: numbers.outputTokens!,
        })
      : "");

  const field = (label: string, value: string, set: (value: string) => void, name: string) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={`${id}-${name}`}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(event) => set(event.target.value)}
        aria-invalid={parseCount(value) === null}
        className="control mt-1 tabular-nums"
      />
    </div>
  );

  return (
    <div ref={root} className="rounded-lg border-2 border-ink bg-white p-5" data-embed>
      <p className="wide text-xl">Is your LLM bill overkill?</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-model`} className="text-sm font-semibold">
            Model you use
          </label>
          <select
            id={`${id}-model`}
            value={modelId}
            onChange={(event) => setModelId(event.target.value)}
            className="control mt-1"
          >
            {PROVIDER_IDS.map((provider) => (
              <optgroup key={provider} label={PROVIDERS[provider].name}>
                {MODELS.filter((model) => model.provider === provider).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-task`} className="text-sm font-semibold">
            What it does
          </label>
          <select
            id={`${id}-task`}
            value={task}
            onChange={(event) => setTask(event.target.value as TaskType)}
            className="control mt-1"
          >
            {TASK_TYPES.map((type) => (
              <option key={type} value={type}>
                {TASK_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        {field("Requests a month", requests, setRequests, "requests")}
        <div className="grid grid-cols-2 gap-3">
          {field("Input tokens", input, setInput, "input")}
          {field("Output tokens", output, setOutput, "output")}
        </div>
      </div>

      <div className="mt-5 rounded-md bg-tape p-4" role="status">
        {!line ? (
          <p className="font-semibold">Use numbers like 50000 or 50k.</p>
        ) : saving >= 1 ? (
          <p>
            <span className="wide block text-3xl tabular-nums">
              {formatUsd(saving * 12)} a year
            </span>
            <span className="mt-1 block text-sm">
              by moving to {getModel(line.recommendedModelId).name}, before caching and batching.
              Today: {formatUsd(line.currentCost)} a month.
            </span>
          </p>
        ) : (
          <p className="font-semibold">
            No cheaper model is worth the switch for this task. Caching or batching might still
            help.
          </p>
        )}
      </div>
      <p className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <a href={link} target="_blank" rel="noopener" className="button button-solid">
          Full breakdown, free
        </a>
        <span className="text-muted">Official list prices. Nothing you type leaves this page.</span>
      </p>
    </div>
  );
}
