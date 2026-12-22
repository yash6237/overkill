import { PROVIDERS, getModel } from "@/lib/catalog";
import type { LineResult, ModelOption } from "@/lib/engine/types";
import { formatCount, formatPercent, formatRate, formatUsd } from "@/lib/format";
import { TASK_LABELS } from "@/lib/workload/constants";
import { LineLabel } from "./LineLabel";

interface Props {
  result: LineResult;
  index: number;
  reportId?: string;
}

export function LineCard({ result, index, reportId }: Props) {
  const { line } = result;
  const current = getModel(line.modelId);
  const recommended = getModel(result.recommendedModelId);
  const switches = current.id !== recommended.id;
  const publicLabel = line.label || TASK_LABELS[line.task];

  return (
    <article className="card p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div className="max-w-2xl">
          <h3 className="text-xl font-bold">
            {reportId ? (
              <LineLabel reportId={reportId} index={index} publicLabel={publicLabel} />
            ) : (
              publicLabel
            )}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {line.label !== "" &&
              line.label !== TASK_LABELS[line.task] &&
              `${TASK_LABELS[line.task]}. `}
            {formatCount(line.requestsPerMonth)} requests a month,{" "}
            {line.inputTokens.toLocaleString("en-US")} tokens in and{" "}
            {line.outputTokens.toLocaleString("en-US")} out.
          </p>
          <p className="mt-4 text-lg font-bold">
            {switches ? (
              <>
                <span className="font-normal line-through decoration-2">{current.name}</span>
                <span className="mx-2.5" aria-hidden>
                  →
                </span>
                <span className="sr-only">switch to</span>
                <span className="rounded-sm bg-tape px-1.5 py-0.5 text-accent-deep">
                  {recommended.name}
                </span>
              </>
            ) : (
              <>Keep {current.name}</>
            )}
          </p>
          <p className="mt-2">{result.reason}</p>
        </div>
        <dl className="grid grid-cols-3 gap-x-6 tabular-nums sm:gap-x-8">
          <Figure label="Today" value={result.currentCost} />
          <Figure label="Optimised" value={result.optimisedCost} />
          <Figure label="Saved" value={result.savings} />
        </dl>
      </div>

      <h4 className="mt-8 font-bold">
        {result.savings > 0.005 ? "What to do, in order" : "What we checked"}
      </h4>
      <ol className="mt-2 divide-y divide-line border-y border-line">
        {result.levers.map((lever) => (
          <li key={lever.lever} className="flex items-baseline justify-between gap-6 py-2.5">
            <span className={lever.applied ? "" : "text-muted"}>{lever.detail}</span>
            <span className={`shrink-0 tabular-nums ${lever.applied ? "font-bold" : "text-muted"}`}>
              {lever.applied ? `−${formatUsd(lever.saving)}` : "$0"}
            </span>
          </li>
        ))}
      </ol>

      <h4 className="mt-8 font-bold">Your best options</h4>
      <ul className="mt-3 grid gap-x-8 gap-y-6 md:grid-cols-3">
        {result.options.map((option) => (
          <Option key={option.modelId} option={option} />
        ))}
      </ul>

      {(result.breakEvenOutputMultiple !== null || result.notes.length > 0) && (
        <details className="mt-8 border-t border-line pt-4">
          <summary className="cursor-pointer py-1 font-semibold">
            Check this before you {switches ? "switch" : "act"}
          </summary>
          <ul className="mt-2 grid max-w-3xl list-disc gap-2 pl-5">
            {result.breakEvenOutputMultiple !== null && (
              <li>
                We assume {recommended.name} writes as many tokens as {current.name}. Models that
                think longer write more. Switching still pays off up to{" "}
                {result.breakEvenOutputMultiple.toFixed(1)} times your current output.
              </li>
            )}
            {result.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
            {line.repeatedPrefixShare > 0 && (
              <li>
                {formatPercent(line.repeatedPrefixShare)} of your input repeats. Caching only works
                if that part comes first in the prompt and is identical every time.
              </li>
            )}
          </ul>
        </details>
      )}
    </article>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-bold">{formatUsd(value)}</dd>
    </div>
  );
}

function Option({ option }: { option: ModelOption }) {
  const model = getModel(option.modelId);
  return (
    <li className={`border-t-4 pt-3 ${option.isRecommended ? "border-accent" : "border-line"}`}>
      <p className="font-bold">
        {model.name}
        {option.isRecommended && <span className="sr-only"> (recommended)</span>}
      </p>
      <p className="mt-1 text-lg tabular-nums">{formatUsd(option.monthlyCost)} a month</p>
      <p className="mt-1 text-sm">
        <span className="capitalize">{option.tier}</span> tier{option.scored ? "" : " (not scored)"}
        .{" "}
        <a href={PROVIDERS[model.provider].pricingUrl} className="link" rel="noreferrer">
          {formatRate(model.rates.input)} in, {formatRate(model.rates.output)} out
        </a>{" "}
        per 1M tokens.
      </p>
      <p className="mt-2 text-sm text-muted">{option.tradeOff}</p>
    </li>
  );
}
