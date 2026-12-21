import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/lib/server/db";
import { reportEmail } from "@/lib/server/email";
import { IntakeTimeoutError, NotBilledError, runIntake, type CallModel } from "@/lib/server/intake";
import { saveLead } from "@/lib/server/leads";
import { reserveSpend } from "@/lib/server/llm-budget";
import { clientIp, withinLimit } from "@/lib/server/rate-limit";
import { createReport, getReport } from "@/lib/server/reports";
import { useTestDatabase } from "./database";
import { makeLine } from "./helpers";

const DESCRIPTION = "Support bot on GPT-4o, 40k chats a month.";
const GOOD_REPLY = {
  output: {
    isWorkload: true,
    lines: [
      {
        label: "Support bot",
        modelId: "gpt-4o",
        requestsPerMonth: 40_000,
        inputTokens: 1_500,
        outputTokens: 300,
        task: "chat",
        quality: "good_enough",
        repeatedPrefixShare: 0.4,
        deferrableShare: 0,
        inferred: [],
      },
    ],
  },
  inputTokens: 2_500,
  outputTokens: 400,
};

let database: Database;
const spentMicroUsd = async () => {
  const [row] = await database.query<{ total: string }>(
    "select coalesce(sum(micro_usd), 0) as total from llm_spend",
  );
  return Number(row.total);
};

beforeEach(async () => {
  database = await useTestDatabase();
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("LLM_DAILY_BUDGET_USD", "1");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("daily LLM budget", () => {
  it("holds when many requests arrive at once", async () => {
    const results = await Promise.all(Array.from({ length: 30 }, () => reserveSpend(0.1)));
    expect(results.filter(Boolean)).toHaveLength(10);
    expect(await spentMicroUsd()).toBe(1_000_000);
  });

  it("cannot be configured above $5 a day", async () => {
    vi.stubEnv("LLM_DAILY_BUDGET_USD", "500");
    expect(await reserveSpend(5)).toBe(true);
    expect(await reserveSpend(0.01)).toBe(false);
  });

  it("starts again the next day", async () => {
    expect(await reserveSpend(1, new Date("2026-12-21T23:59:00Z"))).toBe(true);
    expect(await reserveSpend(1, new Date("2026-12-21T23:59:30Z"))).toBe(false);
    expect(await reserveSpend(1, new Date("2026-12-22T00:00:01Z"))).toBe(true);
  });
});

describe("runIntake", () => {
  it("records the real cost of a successful call", async () => {
    const result = await runIntake(DESCRIPTION, async () => GOOD_REPLY);
    expect(result.ok).toBe(true);
    // Haiku 5.5: 2,500 x $0.10 + 400 x $0.50 per 1M = 450 millionths of a dollar.
    expect(await spentMicroUsd()).toBe(450);
  });

  it.each<[string, CallModel, string]>([
    ["times out", async () => Promise.reject(new IntakeTimeoutError()), "timeout"],
    ["fails", async () => Promise.reject(new Error("socket hang up")), "error"],
    ["returns junk", async () => ({ ...GOOD_REPLY, output: { lines: "?" } }), "invalid"],
  ])("falls back when the model %s", async (_, callModel, reason) => {
    expect(await runIntake(DESCRIPTION, callModel)).toEqual({ ok: false, reason });
    expect(await spentMicroUsd()).toBeGreaterThan(0);
  });

  it("gives the money back when the API refused the request", async () => {
    await runIntake(DESCRIPTION, async () => Promise.reject(new NotBilledError()));
    expect(await spentMicroUsd()).toBe(0);
  });

  it("does not call the model when it is switched off or over budget", async () => {
    const callModel = vi.fn<CallModel>();
    vi.stubEnv("LLM_DAILY_BUDGET_USD", "0.000001");
    expect(await runIntake(DESCRIPTION, callModel)).toEqual({ ok: false, reason: "budget" });
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await runIntake(DESCRIPTION, callModel)).toEqual({ ok: false, reason: "disabled" });
    expect(callModel).not.toHaveBeenCalled();
  });
});

describe("rate limit", () => {
  const limit = { bucket: "test", max: 2, windowSeconds: 60 };
  const now = new Date("2026-12-21T10:00:10Z");

  it("blocks one IP without affecting others, then resets", async () => {
    expect(await withinLimit(limit, "1.1.1.1", now)).toBe(true);
    expect(await withinLimit(limit, "1.1.1.1", now)).toBe(true);
    expect(await withinLimit(limit, "1.1.1.1", now)).toBe(false);
    expect(await withinLimit(limit, "2.2.2.2", now)).toBe(true);
    expect(await withinLimit(limit, "1.1.1.1", new Date("2026-12-21T10:01:01Z"))).toBe(true);
  });

  it("never stores the IP itself", async () => {
    await withinLimit(limit, "203.0.113.9", now);
    const rows = await database.query("select * from rate_limits");
    expect(JSON.stringify(rows)).not.toContain("203.0.113.9");
  });

  it("prefers the header Vercel sets over one a visitor can send", () => {
    const headers = new Headers({
      "x-forwarded-for": "6.6.6.6",
      "x-vercel-forwarded-for": "1.1.1.1",
    });
    expect(clientIp(headers)).toBe("1.1.1.1");
  });
});

describe("public reports", () => {
  const workload = {
    lines: [makeLine({ id: "x", label: "Acme Corp secret bot", modelId: "gpt-4o" })],
    excludedProviders: [],
  };

  it("contain no free text, email or company name", async () => {
    const { id } = await createReport(workload);
    await saveLead({ reportId: id, kind: "report", email: "ana@acme.test", company: "Acme Corp" });
    const stored = await getReport(id);
    expect(stored?.report.currentMonthly).toBeGreaterThan(0);
    expect(JSON.stringify(stored)).not.toMatch(/acme|ana@/i);
  });

  it("return nothing for unknown or malformed ids", async () => {
    expect(await getReport("AAAAAAAAAAAAAAAA")).toBeNull();
    expect(await getReport("'; drop table reports; --")).toBeNull();
  });

  it("save the same person once per report", async () => {
    const { id } = await createReport(workload);
    const lead = { reportId: id, kind: "report" as const, email: "ana@acme.test" };
    expect(await saveLead(lead)).toBe(true);
    expect(await saveLead(lead)).toBe(false);
  });

  it("are linked from the email with matching numbers", async () => {
    const { id, report } = await createReport(workload);
    const email = reportEmail("report", report, `https://example.test/r/${id}`);
    expect(email.html).toContain(`https://example.test/r/${id}`);
    expect(email.subject).toContain("savings");
  });
});
