"use client";

import { useId, useState } from "react";
import { postJson } from "@/lib/api";
import { SPEND_BANDS, type LeadKind } from "@/lib/lead-options";

const COPY: Record<LeadKind, { button: string; done: string }> = {
  report: { button: "Email me this report", done: "Sent. Check your inbox for the link." },
  call: { button: "Ask for a call", done: "Thanks. We will email you to find a time." },
  price_alert: {
    button: "Tell me when prices drop",
    done: "Done. We will email you when a price change affects this setup.",
  },
};

interface Props {
  reportId: string;
  kind: LeadKind;
  /** Company, role and spend. Worth asking only where someone will follow up. */
  askDetails?: boolean;
}

export function LeadForm({ reportId, kind, askDetails = false }: Props) {
  const id = useId();
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim() || undefined;
    setStatus("sending");
    setMessage(null);
    const result = await postJson<{ emailed: boolean }>("/api/leads", {
      reportId,
      kind,
      email: text("email"),
      company: text("company"),
      role: text("role"),
      spendBand: text("spendBand"),
      website: text("website"),
    });
    if (!result.ok) {
      setStatus("idle");
      setMessage(result.message);
      return;
    }
    setStatus("done");
    setMessage(
      result.data.emailed || kind !== "report"
        ? COPY[kind].done
        : "Saved, but the email did not go out. Bookmark this page to keep your report.",
    );
  }

  if (status === "done") {
    return (
      <p role="status" className="text-lg font-bold">
        {message}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid max-w-xl gap-4">
      <div>
        <label htmlFor={`${id}-email`} className="text-sm font-semibold">
          Work email
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="control mt-1.5"
        />
      </div>
      {askDetails && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${id}-company`} className="text-sm font-semibold">
              Company <span className="font-normal">(optional)</span>
            </label>
            <input
              id={`${id}-company`}
              name="company"
              maxLength={100}
              autoComplete="organization"
              className="control mt-1.5"
            />
          </div>
          <div>
            <label htmlFor={`${id}-role`} className="text-sm font-semibold">
              Role <span className="font-normal">(optional)</span>
            </label>
            <input
              id={`${id}-role`}
              name="role"
              maxLength={100}
              autoComplete="organization-title"
              className="control mt-1.5"
            />
          </div>
          <div>
            <label htmlFor={`${id}-spend`} className="text-sm font-semibold">
              LLM spend <span className="font-normal">(optional)</span>
            </label>
            <select id={`${id}-spend`} name="spendBand" className="control mt-1.5">
              <option value="">Choose…</option>
              {SPEND_BANDS.map((band) => (
                <option key={band}>{band}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="button button-solid" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : COPY[kind].button}
        </button>
        <div role="alert">
          {message && (
            <p className="rounded-md bg-white px-3 py-2 font-semibold text-alarm">{message}</p>
          )}
        </div>
      </div>
    </form>
  );
}
