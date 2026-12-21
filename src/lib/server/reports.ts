import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { analyseWorkload, type Report } from "@/lib/engine";
import { TASK_LABELS, type Workload } from "@/lib/workload/schema";
import { getDatabase } from "./db";

export interface StoredReport {
  id: string;
  createdAt: Date;
  report: Report;
  excludedProviders: Workload["excludedProviders"];
}

const REPORT_ID = /^[A-Za-z0-9_-]{16}$/;

/**
 * Report pages are public, so whatever is stored here must be safe to publish. Line labels are free
 * text and could name a customer, so they are replaced before saving. The browser that made the
 * report keeps the originals. Emails and company names live in another table.
 */
export function withoutPrivateText(workload: Workload): Workload {
  return {
    ...workload,
    lines: workload.lines.map((line, index) => ({
      ...line,
      id: `line-${index + 1}`,
      label: TASK_LABELS[line.task],
    })),
  };
}

/** Always recalculates on the server, so a shared page can only show numbers our engine produced. */
export async function createReport(workload: Workload): Promise<{ id: string; report: Report }> {
  const publicWorkload = withoutPrivateText(workload);
  const report = analyseWorkload(publicWorkload);
  const id = randomBytes(12).toString("base64url");
  const database = await getDatabase();
  await database.query(
    "insert into reports (id, workload, result, monthly_savings) values ($1, $2, $3, $4)",
    [id, JSON.stringify(publicWorkload), JSON.stringify(report), report.monthlySavings],
  );
  return { id, report };
}

/** Cached per request: the page, its metadata and its social image all ask for the same report. */
export const getReport = cache(async (id: string): Promise<StoredReport | null> => {
  if (!REPORT_ID.test(id)) return null;
  const database = await getDatabase();
  const [row] = await database.query<{
    id: string;
    created_at: string | Date;
    workload: Workload;
    result: Report;
  }>("select id, created_at, workload, result from reports where id = $1", [id]);
  if (!row) return null;
  return {
    id: row.id,
    createdAt: new Date(row.created_at),
    report: row.result,
    excludedProviders: row.workload.excludedProviders,
  };
});
