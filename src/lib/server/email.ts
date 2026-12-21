import "server-only";
import type { Report } from "@/lib/engine";
import { formatUsd } from "@/lib/format";
import type { Lead } from "@/lib/leads";
import { env } from "./env";

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const OPENERS: Record<Lead["kind"], string> = {
  report: "Here is the report you saved.",
  call: "Thanks for asking for a call. We will reply to this address to find a time. Here is the report we will talk through.",
  price_alert: "You are on the list. We will email you when a price change affects this setup.",
};

/** Contains only numbers and our own text, so nothing a visitor typed reaches the HTML. */
export function reportEmail(kind: Lead["kind"], report: Report, reportUrl: string): EmailContent {
  const isEfficient = report.verdict === "efficient";
  const subject = isEfficient
    ? "Your Overkill report: your setup is already efficient"
    : `Your Overkill report: ${formatUsd(report.annualSavings)} a year in possible savings`;
  const rows: [string, string][] = [
    ["Today", `${formatUsd(report.currentMonthly)} a month`],
    ["Optimised", `${formatUsd(report.optimisedMonthly)} a month`],
    ["Possible savings", `${formatUsd(report.monthlySavings)} a month`],
  ];

  const text = [
    OPENERS[kind],
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    `Open the report: ${reportUrl}`,
    "",
    "Run your own evals before switching models.",
  ].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#14171f;max-width:520px">
<p>${OPENERS[kind]}</p>
<table style="border-collapse:collapse;margin:16px 0">${rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 24px 6px 0;color:#565d6d">${label}</td><td style="padding:6px 0"><strong>${value}</strong></td></tr>`,
    )
    .join("")}</table>
<p><a href="${reportUrl}" style="display:inline-block;background:#14171f;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none">Open the report</a></p>
<p style="color:#565d6d;font-size:14px">Run your own evals before switching models.</p>
</div>`;

  return { subject, html, text };
}

/** Returns whether the email was accepted. A failure must not lose the lead, so it never throws. */
export async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  if (!env.resendApiKey || !env.emailFrom) {
    console.warn("email skipped: RESEND_API_KEY or EMAIL_FROM is not set");
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: env.emailFrom, to: [to], ...content }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) console.error("email failed: Resend returned", response.status);
    return response.ok;
  } catch (error) {
    console.error("email failed:", error instanceof Error ? error.message : error);
    return false;
  }
}
