"use client";

import { MODELS, PROVIDERS, PROVIDER_IDS } from "@/lib/catalog";
import type { IntakeField } from "@/lib/intake/schema";
import {
  LIMITS,
  QUALITY_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_LABELS,
  TASK_TYPES,
} from "@/lib/workload/constants";
import { fieldId, numberError, type DraftLine, type NumberField } from "./draft";

interface Props {
  line: DraftLine;
  index: number;
  showErrors: boolean;
  onChange: (change: Partial<DraftLine>, touched?: IntakeField) => void;
  onRemove?: () => void;
}

export function LineEditor({ line, index, showErrors, onChange, onRemove }: Props) {
  const guessed = (field: IntakeField) => line.inferred.includes(field);
  const id = (field: string) => fieldId(line.id, field);

  const numberField = (field: NumberField, label: string, hint: string, placeholder: string) => {
    const error = showErrors ? numberError(field, line[field]) : null;
    return (
      <Field id={id(field)} label={label} hint={hint} guessed={guessed(field)} error={error}>
        <input
          id={id(field)}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={line[field]}
          aria-invalid={error !== null}
          aria-describedby={`${id(field)}-hint ${id(field)}-error`}
          onChange={(event) => onChange({ [field]: event.target.value }, field)}
          className="control tabular-nums"
        />
      </Field>
    );
  };

  const percentField = (
    key: "repeatedPrefix" | "deferrable",
    field: IntakeField,
    label: string,
    hint: string,
  ) => (
    <Field id={id(key)} label={label} hint={hint} guessed={guessed(field)} value={`${line[key]}%`}>
      <input
        id={id(key)}
        type="range"
        min={0}
        max={100}
        step={5}
        value={line[key]}
        aria-valuetext={`${line[key]} percent`}
        aria-describedby={`${id(key)}-hint`}
        onChange={(event) => onChange({ [key]: Number(event.target.value) }, field)}
        className="h-11 w-full cursor-pointer accent-accent-deep"
      />
    </Field>
  );

  const checkbox = (key: "alreadyCaching" | "alreadyBatching", label: string) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
      <input
        type="checkbox"
        checked={line[key]}
        onChange={(event) => onChange({ [key]: event.target.checked })}
        className="size-5 shrink-0 accent-accent-deep"
      />
      {label}
    </label>
  );

  return (
    <fieldset className="card p-5 sm:p-7">
      <legend className="sr-only">Workload {index + 1}</legend>
      <div className="flex items-end gap-4">
        <div className="grow">
          <label htmlFor={id("label")} className="text-sm font-semibold">
            Workload {index + 1} name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={id("label")}
            value={line.label}
            maxLength={LIMITS.labelLength}
            autoComplete="off"
            placeholder="Support bot"
            onChange={(event) => onChange({ label: event.target.value })}
            className="control mt-1.5"
          />
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove workload ${index + 1}`}
            className="link min-h-11 cursor-pointer text-sm font-semibold"
          >
            Remove
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-x-6 gap-y-6 md:grid-cols-3">
        <Field id={id("modelId")} label="Model you use today" guessed={guessed("modelId")}>
          <select
            id={id("modelId")}
            value={line.modelId}
            onChange={(event) => onChange({ modelId: event.target.value }, "modelId")}
            className="control"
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
        </Field>
        <Field id={id("task")} label="Task" guessed={guessed("task")}>
          <select
            id={id("task")}
            value={line.task}
            onChange={(event) =>
              onChange({ task: event.target.value as DraftLine["task"] }, "task")
            }
            className="control"
          >
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {TASK_LABELS[task]}
              </option>
            ))}
          </select>
        </Field>
        <Field id={id("quality")} label="Quality you need" guessed={guessed("quality")}>
          <select
            id={id("quality")}
            value={line.quality}
            onChange={(event) =>
              onChange({ quality: event.target.value as DraftLine["quality"] }, "quality")
            }
            className="control"
          >
            {QUALITY_REQUIREMENTS.map((quality) => (
              <option key={quality} value={quality}>
                {QUALITY_LABELS[quality]}
              </option>
            ))}
          </select>
        </Field>

        {numberField("requestsPerMonth", "Requests a month", "API calls, not users.", "40k")}
        {numberField(
          "inputTokens",
          "Input tokens per request",
          "System prompt, context and message. 750 words is about 1,000 tokens.",
          "2,000",
        )}
        {numberField(
          "outputTokens",
          "Output tokens per request",
          "Include reasoning tokens if your model thinks first.",
          "300",
        )}
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-4 border-t border-line pt-6 md:grid-cols-2">
        <div>
          {percentField(
            "repeatedPrefix",
            "repeatedPrefixShare",
            "Input that repeats every time",
            "The identical start of each prompt, such as a system prompt.",
          )}
          {checkbox("alreadyCaching", "We already pay cached-input prices for this")}
        </div>
        <div>
          {percentField(
            "deferrable",
            "deferrableShare",
            "Requests that can wait 24 hours",
            "Nightly jobs, backfills, anything nobody is waiting for.",
          )}
          {checkbox("alreadyBatching", "We already send these through a batch API")}
        </div>
      </div>
    </fieldset>
  );
}

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  value?: string;
  guessed: boolean;
  error?: string | null;
  children: React.ReactNode;
}

function Field({ id, label, hint, value, guessed, error, children }: FieldProps) {
  return (
    <div>
      <div className="mb-1.5 flex min-h-6 items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
          {guessed && (
            <span className="ml-2 rounded-sm bg-tape px-1.5 py-0.5 text-xs font-bold">
              Our guess
            </span>
          )}
        </label>
        {value && <span className="font-bold tabular-nums">{value}</span>}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-alarm">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
