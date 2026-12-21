import "server-only";
import { createHmac } from "node:crypto";
import { getDatabase } from "./db";
import { env } from "./env";

export interface Limit {
  bucket: string;
  max: number;
  windowSeconds: number;
}

export const LIMITS_PER_IP = {
  intake: { bucket: "intake", max: 10, windowSeconds: 3_600 },
  report: { bucket: "report", max: 40, windowSeconds: 3_600 },
  lead: { bucket: "lead", max: 5, windowSeconds: 3_600 },
} satisfies Record<string, Limit>;

/**
 * Vercel overwrites these headers at its edge, so a visitor cannot forge them there. Behind another
 * proxy, make sure it does the same.
 */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for") ??
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
  );
}

/** We need to recognise a returning IP, not know it, so only a keyed hash is stored. */
function hashIp(ip: string): string {
  const secret = env.ipHashSecret ?? env.databaseUrl ?? "local-development";
  return createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);
}

/** Counts this request and reports whether it is still within the limit. Fixed window. */
export async function withinLimit(limit: Limit, ip: string, now = new Date()): Promise<boolean> {
  const windowMs = limit.windowSeconds * 1_000;
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs).toISOString();
  const database = await getDatabase();

  const [row] = await database.query<{ hits: number }>(
    `insert into rate_limits (bucket, client, window_start, hits) values ($1, $2, $3, 1)
     on conflict (bucket, client, window_start) do update set hits = rate_limits.hits + 1
     returning hits`,
    [limit.bucket, hashIp(ip), windowStart],
  );

  if (row.hits === 1) {
    // First request of a new window: a cheap moment to drop everyone's expired rows.
    await database.query("delete from rate_limits where window_start < $1", [
      new Date(now.getTime() - 86_400_000).toISOString(),
    ]);
  }
  return row.hits <= limit.max;
}
