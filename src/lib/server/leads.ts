import "server-only";
import type { Lead } from "@/lib/leads";
import { getDatabase } from "./db";

/** Returns false when this person already asked for the same thing on the same report. */
export async function saveLead(lead: Lead): Promise<boolean> {
  const database = await getDatabase();
  const rows = await database.query(
    `insert into leads (report_id, kind, email, company, role, spend_band)
     values ($1, $2, $3, $4, $5, $6)
     on conflict (report_id, email, kind) do nothing
     returning id`,
    [
      lead.reportId,
      lead.kind,
      lead.email,
      lead.company ?? null,
      lead.role ?? null,
      lead.spendBand ?? null,
    ],
  );
  return rows.length === 1;
}
