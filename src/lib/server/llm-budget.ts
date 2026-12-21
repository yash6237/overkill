import "server-only";
import { getDatabase } from "./db";
import { env } from "./env";

const toMicroUsd = (usd: number) => Math.ceil(usd * 1_000_000);
const utcDay = (now: Date) => now.toISOString().slice(0, 10);

/**
 * Reserves the most a call could cost before making it. The check and the increment are one SQL
 * statement, so parallel requests cannot slip past the cap together.
 *
 * Returns false when today's budget cannot cover the call.
 */
export async function reserveSpend(maxCostUsd: number, now = new Date()): Promise<boolean> {
  const cost = toMicroUsd(maxCostUsd);
  const cap = toMicroUsd(env.dailyLlmBudgetUsd);
  if (cost > cap) return false;

  const database = await getDatabase();
  const rows = await database.query(
    `insert into llm_spend (day, micro_usd) values ($1, $2)
     on conflict (day) do update set micro_usd = llm_spend.micro_usd + excluded.micro_usd
       where llm_spend.micro_usd + excluded.micro_usd <= $3
     returning micro_usd`,
    [utcDay(now), cost, cap],
  );
  return rows.length === 1;
}

/** Gives back what the call did not use. Only call this when the real cost is known. */
export async function settleSpend(
  reservedUsd: number,
  actualUsd: number,
  now = new Date(),
): Promise<void> {
  const unused = toMicroUsd(reservedUsd) - toMicroUsd(actualUsd);
  if (unused <= 0) return;
  const database = await getDatabase();
  await database.query("update llm_spend set micro_usd = micro_usd - $2 where day = $1", [
    utcDay(now),
    unused,
  ]);
}
