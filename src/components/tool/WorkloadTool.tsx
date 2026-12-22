"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PROVIDERS, PROVIDER_IDS, type ProviderId } from "@/lib/catalog";
import type { Report } from "@/lib/engine";
import type { IntakeField, IntakeLine } from "@/lib/intake/schema";
import { postJson } from "@/lib/api";
import { saveLabels } from "@/lib/report-labels";
import { LIMITS } from "@/lib/workload/constants";
import {
  NUMBER_FIELDS,
  emptyLine,
  fieldId,
  fromIntake,
  fromUsage,
  numberError,
  toWorkload,
  type DraftLine,
} from "./draft";
import { Backdrop } from "@/components/Backdrop";
import { IntakeBox } from "./IntakeBox";
import { LineEditor } from "./LineEditor";
import { UsageImport } from "./UsageImport";
import type { MonthlyUsage } from "@/lib/usage-import";
import { updateDraft, useDraft } from "./store";

// Only needed when a report cannot be saved, so most visitors never download it.
const ReportView = dynamic(() =>
  import("@/components/report/ReportView").then((module) => module.ReportView),
);

export function WorkloadTool({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const draft = useDraft();
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState<"idle" | "calculating">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [unsaved, setUnsaved] = useState<Report | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Numbers handed over by the embeddable calculator: show them first.
  useEffect(() => {
    if (!draft.handedOver) return;
    heading.current?.focus();
    heading.current?.scrollIntoView();
  }, [draft.handedOver]);

  const guesses = draft.lines.reduce((total, line) => total + line.inferred.length, 0);

  function changeLine(id: string, change: Partial<DraftLine>, touched?: IntakeField) {
    updateDraft((current) => ({
      ...current,
      lines: current.lines.map((line) =>
        line.id === id
          ? { ...line, ...change, inferred: line.inferred.filter((field) => field !== touched) }
          : line,
      ),
    }));
  }

  function toggleProvider(provider: ProviderId) {
    updateDraft((current) => ({
      ...current,
      excludedProviders: current.excludedProviders.includes(provider)
        ? current.excludedProviders.filter((id) => id !== provider)
        : [...current.excludedProviders, provider],
    }));
  }

  function applyIntake(lines: IntakeLine[]) {
    updateDraft((current) => ({
      ...current,
      lines: lines.map((line) => fromIntake(line, crypto.randomUUID())),
    }));
    setShowErrors(false);
    setUnsaved(null);
    const jobs = lines.length === 1 ? "1 workload" : `${lines.length} workloads`;
    setNotice(`We found ${jobs}. Check the numbers before you continue.`);
    heading.current?.focus();
    heading.current?.scrollIntoView();
  }

  function applyUsage(lines: MonthlyUsage[], skipped: string) {
    updateDraft((current) => ({
      ...current,
      lines: lines.map((line) => fromUsage(line, crypto.randomUUID())),
    }));
    setShowErrors(false);
    setUnsaved(null);
    const jobs = lines.length === 1 ? "1 model" : `${lines.length} models`;
    setNotice(
      `We read ${jobs} from your file. Pick the task and quality for each. ${skipped}`.trim(),
    );
    heading.current?.focus();
  }

  async function calculate(event: React.FormEvent) {
    event.preventDefault();
    const invalid = draft.lines
      .flatMap((line) => NUMBER_FIELDS.map((field) => ({ line, field })))
      .find(({ line, field }) => numberError(field, line[field]) !== null);
    setShowErrors(true);
    if (invalid) {
      document.getElementById(fieldId(invalid.line.id, invalid.field))?.focus();
      return;
    }

    setStatus("calculating");
    setProblem(null);
    const workload = toWorkload(draft);
    const result = await postJson<{ id: string }>("/api/reports", workload);
    if (result.ok) {
      saveLabels(
        result.data.id,
        workload.lines.map((line) => line.label),
      );
      router.push(`/r/${result.data.id}`);
      return; // Stay in the "calculating" state until the page changes.
    }

    // Saving failed, but the maths does not need a server.
    const { analyseWorkload } = await import("@/lib/engine");
    setUnsaved(analyseWorkload(workload));
    setProblem(`${result.message} Your results are below, but there is no link to share yet.`);
    setStatus("idle");
  }

  return (
    <>
      <section className="stage px-5 pt-10 pb-14 sm:px-8 sm:pt-20 sm:pb-24">
        <Backdrop />
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          {children}
          <IntakeBox onRead={applyIntake} />
        </div>
      </section>

      <section className="px-5 py-12 sm:px-8 sm:py-16">
        <form onSubmit={calculate} noValidate className="mx-auto max-w-6xl">
          <h2
            id="workload"
            ref={heading}
            tabIndex={-1}
            className="wide text-3xl focus:outline-none sm:text-4xl"
          >
            Your workload
          </h2>
          <p role="status" className="mt-2 max-w-2xl text-muted">
            {notice ||
              (draft.handedOver
                ? "We brought your numbers over. Set quality, caching and batching, then press the button."
                : "One card for each job you use an LLM for. We save this in your browser.")}
          </p>
          {guesses > 0 && (
            <p className="mt-2 max-w-2xl text-muted">
              Values marked{" "}
              <span className="rounded-sm bg-tape px-1.5 py-0.5 font-bold text-ink">Our guess</span>{" "}
              were not in your description or file. Nothing is calculated until you press the
              button.
            </p>
          )}

          <UsageImport onImport={applyUsage} />

          <div className="mt-6 grid gap-4">
            {draft.lines.map((line, index) => (
              <LineEditor
                key={line.id}
                line={line}
                index={index}
                showErrors={showErrors}
                onChange={(change, touched) => changeLine(line.id, change, touched)}
                onRemove={
                  draft.lines.length > 1
                    ? () =>
                        updateDraft((current) => ({
                          ...current,
                          lines: current.lines.filter(({ id }) => id !== line.id),
                        }))
                    : undefined
                }
              />
            ))}
          </div>

          <details className="mt-4 rounded-lg border border-line px-5 py-3">
            <summary className="cursor-pointer py-1 font-semibold">
              Providers you cannot use
              {draft.excludedProviders.length > 0 &&
                ` (${draft.excludedProviders.length} ruled out)`}
            </summary>
            <fieldset className="flex flex-wrap gap-x-6 pt-2">
              <legend className="text-sm text-muted">
                We will not recommend these. Useful for data-residency or contract reasons.
              </legend>
              {PROVIDER_IDS.map((provider) => (
                <label key={provider} className="flex min-h-11 cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={draft.excludedProviders.includes(provider)}
                    onChange={() => toggleProvider(provider)}
                    className="size-5 accent-accent-deep"
                  />
                  {PROVIDERS[provider].name}
                </label>
              ))}
            </fieldset>
          </details>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              className="button button-solid px-8 text-lg"
              disabled={status === "calculating"}
            >
              {status === "calculating" ? "Calculating…" : "Show my savings"}
            </button>
            {draft.lines.length < LIMITS.lines && (
              <button
                type="button"
                className="button button-plain"
                onClick={() => {
                  setShowErrors(false);
                  updateDraft((current) => ({
                    ...current,
                    lines: [...current.lines, emptyLine(crypto.randomUUID())],
                  }));
                }}
              >
                Add another workload
              </button>
            )}
          </div>
          <p className="mt-4 max-w-2xl text-sm text-muted">
            Your report gets its own link. Anyone with that link can see the models, volumes and
            savings, but never the names you typed or your email.
          </p>
          <div role="alert">
            {problem && <p className="mt-4 max-w-2xl font-semibold text-alarm">{problem}</p>}
          </div>
        </form>
      </section>

      {unsaved && <ReportView report={unsaved} />}
    </>
  );
}
