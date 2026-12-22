"use client";

import { useState } from "react";
import { postJson } from "@/lib/api";
import type { IntakeLine } from "@/lib/intake/schema";
import { MAX_DESCRIPTION_LENGTH, MIN_DESCRIPTION_LENGTH } from "@/lib/workload/constants";
import { updateDraft, useDraft } from "./store";

const EXAMPLE =
  "We run a support bot on GPT-4o, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets a month.";

export function IntakeBox({ onRead }: { onRead: (lines: IntakeLine[]) => void }) {
  const { description } = useDraft();
  const [status, setStatus] = useState<"idle" | "reading">("idle");
  const [problem, setProblem] = useState<string | null>(null);

  const setDescription = (value: string) => {
    setProblem(null);
    updateDraft((draft) => ({ ...draft, description: value }));
  };

  async function read(event: React.FormEvent) {
    event.preventDefault();
    if (description.trim().length < MIN_DESCRIPTION_LENGTH) {
      setProblem("Add a little more: what the model does, which one, and roughly how often.");
      return;
    }
    setStatus("reading");
    setProblem(null);
    const result = await postJson<{ lines: IntakeLine[] }>("/api/intake", { description });
    setStatus("idle");
    if (result.ok) onRead(result.data.lines);
    else setProblem(result.message);
  }

  return (
    <form onSubmit={read} noValidate className="glass rounded-2xl p-5 sm:p-7">
      <label htmlFor="description" className="block font-bold">
        How do you use LLMs?
      </label>
      <p id="description-hint" className="mt-1 text-sm text-haze">
        Which model, what for, how often. Rough numbers are fine.
      </p>
      <textarea
        id="description"
        rows={4}
        maxLength={MAX_DESCRIPTION_LENGTH}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder={EXAMPLE}
        aria-describedby="description-hint intake-problem"
        className="control control-dark mt-3 text-lg leading-snug"
      />
      <div id="intake-problem" role="alert">
        {problem && (
          <p className="mt-2 rounded-md bg-white px-3 py-2 font-semibold text-alarm">{problem}</p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className="button button-solid" disabled={status === "reading"}>
          {status === "reading" ? "Reading…" : "Fill in my workload"}
        </button>
        {description ? (
          <a href="#workload" className="link font-semibold text-accent-bright">
            Skip to the form
          </a>
        ) : (
          <button
            type="button"
            className="link cursor-pointer font-semibold text-accent-bright"
            onClick={() => setDescription(EXAMPLE)}
          >
            Use the example
          </button>
        )}
      </div>
      <p className="mt-4 text-sm text-haze">
        Claude reads this text to fill in the form. We do not store it. Leave out customer names.
      </p>
    </form>
  );
}
