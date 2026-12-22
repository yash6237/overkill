import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import {
  BENCHMARKS,
  BENCHMARKS_CHECKED_ON,
  MODELS,
  PRICES_CHECKED_ON,
  PROVIDERS,
  PROVIDER_IDS,
  isScored,
  tierFor,
} from "@/lib/catalog";
import {
  BATCH_CACHE_HIT_RATE,
  EASY_REQUEST_SHARE,
  MAX_CACHE_HIT_RATE,
  METERLINE_DISCOUNT,
  MIN_ROUTING_SAVING,
  MIN_SWITCH_SAVING,
  SAME_PROVIDER_MARGIN,
} from "@/lib/engine/assumptions";
import { formatPercent, formatRate } from "@/lib/format";
import { TASK_LABELS, TASK_TYPES } from "@/lib/workload/constants";

export const metadata: Metadata = {
  title: "Methodology and sources",
  description: "Every price, benchmark score and assumption behind an Overkill report.",
  alternates: { canonical: "/methodology" },
};

const STEPS = [
  {
    name: "Cheaper model",
    body: `First, because every later saving depends on which model you pay for. We look for models whose quality tier meets the bar you set, and switch only if it saves at least ${formatPercent(MIN_SWITCH_SAVING)}. If your current provider is within ${formatPercent(SAME_PROVIDER_MARGIN)} of the cheapest option, we keep you there.`,
  },
  {
    name: "Batch and off-peak",
    body: "The requests that can wait move to half price. This comes before caching because some providers do not combine the two discounts. Where they do not, we compare both and keep the cheaper one.",
  },
  {
    name: "Prompt caching",
    body: `We use each provider's own price for writing to and reading from the cache, and its minimum prompt length. How often the cache is still warm depends on your volume: we treat requests as arriving at random and never assume better than ${formatPercent(MAX_CACHE_HIT_RATE)}, or ${formatPercent(BATCH_CACHE_HIT_RATE)} inside a batch.`,
  },
  {
    name: "Routing",
    body: `Last, on whatever is left. If "good enough is fine", the easiest live requests go one quality tier down: ${formatPercent(EASY_REQUEST_SHARE.chat)} for chat, RAG and summaries, ${formatPercent(EASY_REQUEST_SHARE.code)} for code, ${formatPercent(EASY_REQUEST_SHARE.agentic)} for agents. We skip it when it saves less than ${formatPercent(MIN_ROUTING_SAVING)}, and always when you need frontier quality.`,
  },
];

export default function Methodology() {
  const current = MODELS.filter((model) => !model.legacy);
  return (
    <>
      <SiteHeader>
        <Link href="/" className="button button-solid min-h-10 px-4">
          Check your bill
        </Link>
      </SiteHeader>
      <main id="main">
        <div className="stage px-5 py-14 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <p className="eyebrow text-accent-bright">Methodology</p>
            <h1 className="wide mt-4 text-4xl sm:text-6xl">How we get the numbers</h1>
            <p className="mt-5 max-w-2xl text-lg text-white/80">
              No AI is involved in any cost or recommendation. Here is everything that is, so you
              can disagree with it.
            </p>
          </div>
        </div>
        <div className="px-5 py-12 sm:px-8 sm:py-16">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-16">
            <section>
              <h2 className="wide text-2xl sm:text-3xl">Four levers, in this order</h2>
              <ol className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
                {STEPS.map((step, index) => (
                  <li key={step.name} className="card p-5 sm:p-6">
                    <h3 className="flex items-center gap-3 text-lg font-bold">
                      <span className="wide grid size-8 place-items-center rounded-lg bg-night text-sm text-accent-bright">
                        {index + 1}
                      </span>
                      {step.name}
                    </h3>
                    <p className="mt-2">{step.body}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-8 max-w-2xl">
                Meterline&apos;s {formatPercent(METERLINE_DISCOUNT)} discount is worked out on the
                optimised bill and shown separately. It is never part of the savings figure.
              </p>
            </section>

            <section>
              <h2 className="wide text-2xl sm:text-3xl">Quality tiers</h2>
              <p className="mt-3 max-w-2xl">
                Each tier compares a model with the best one on the public benchmarks closest to the
                task, using{" "}
                <a href="https://artificialanalysis.ai/leaderboards/models" className="link">
                  Artificial Analysis
                </a>{" "}
                scores read on {BENCHMARKS_CHECKED_ON}.
              </p>
              <Table label="Quality tier of each model by task">
                <thead>
                  <tr>
                    <Th>Model</Th>
                    {TASK_TYPES.map((task) => (
                      <Th key={task}>{TASK_LABELS[task]}</Th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {current.map((model) => (
                    <tr key={model.id} className="border-t border-line">
                      <RowHeader>
                        {model.name}
                        {BENCHMARKS[model.id]?.effort === "max" && " †"}
                        {!isScored(model.id) && " ‡"}
                      </RowHeader>
                      {TASK_TYPES.map((task) => {
                        const tier = tierFor(model.id, task);
                        return (
                          <td
                            key={task}
                            className={`px-3 py-2 capitalize ${tier === "frontier" ? "font-bold" : ""} ${tier === "light" ? "text-muted" : ""}`}
                          >
                            {tier}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </Table>
              <p className="mt-3 max-w-2xl text-sm text-muted">
                † Only scored at its most expensive setting, so held one tier lower. ‡ No current
                score, so treated as light and rarely recommended.
              </p>
            </section>

            <section>
              <h2 className="wide text-2xl sm:text-3xl">Prices</h2>
              <p className="mt-3 max-w-2xl">
                US dollars per 1M tokens at standard rates, read from each provider&apos;s own page
                on {PRICES_CHECKED_ON}. DeepSeek is shown at its peak price.
              </p>
              <Table label="Model prices per 1M tokens">
                <thead>
                  <tr>
                    <Th>Model</Th>
                    <Th numeric>Input</Th>
                    <Th numeric>Output</Th>
                    <Th numeric>Cache read</Th>
                    <Th numeric>Cache write</Th>
                  </tr>
                </thead>
                {PROVIDER_IDS.map((provider) => (
                  <tbody key={provider}>
                    <tr className="border-t border-line bg-page">
                      <th colSpan={5} scope="rowgroup" className="px-3 py-2 text-left">
                        <a href={PROVIDERS[provider].pricingUrl} className="link font-bold">
                          {PROVIDERS[provider].name}
                        </a>
                      </th>
                    </tr>
                    {MODELS.filter((model) => model.provider === provider).map((model) => (
                      <tr key={model.id} className="border-t border-line">
                        <RowHeader>{model.name}</RowHeader>
                        {[
                          model.rates.input,
                          model.rates.output,
                          model.rates.cacheRead,
                          model.rates.cacheWrite,
                        ].map((rate, column) => (
                          <td key={column} className="px-3 py-2 text-right tabular-nums">
                            {rate === null ? "None" : formatRate(rate)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </Table>
            </section>

            <section>
              <h2 className="wide text-2xl sm:text-3xl">What we cannot know</h2>
              <ul className="mt-4 grid max-w-2xl list-disc gap-3 pl-5">
                <li>
                  How many tokens a new model will write. Models that reason longer cost more than
                  their price suggests. Each switch shows how much more output it can absorb.
                </li>
                <li>
                  Whether your bill already includes caching. OpenAI, Google, DeepSeek and Groq
                  apply it automatically. Tick the box in the form if yours does.
                </li>
                <li>
                  How well a model does on your prompts. Benchmarks narrow the list. Your own tests
                  decide.
                </li>
                <li>
                  How different tokenizers split the same text, except between Claude generations,
                  where Anthropic documents a difference of about 30% and we include it.
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

function Table({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="mt-5 overflow-x-auto rounded-lg bg-white"
    >
      <table className="w-full min-w-2xl border-collapse text-sm">{children}</table>
    </div>
  );
}

function Th({ numeric, children }: { numeric?: boolean; children: React.ReactNode }) {
  return (
    <th scope="col" className={`px-3 py-3 align-bottom ${numeric ? "text-right" : "text-left"}`}>
      {children}
    </th>
  );
}

function RowHeader({ children }: { children: React.ReactNode }) {
  return (
    <th scope="row" className="px-3 py-2 text-left font-semibold whitespace-nowrap">
      {children}
    </th>
  );
}
