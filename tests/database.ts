import { PGlite } from "@electric-sql/pglite";
import { setDatabase, wrapPglite, type Database } from "@/lib/server/db";
import { SCHEMA } from "@/lib/server/schema";

let shared: Promise<Database> | undefined;

/** In-memory Postgres with the production schema. Started once per file and emptied on each call. */
export async function useTestDatabase(): Promise<Database> {
  shared ??= start();
  const database = await shared;
  await database.query("truncate reports, leads, rate_limits, llm_spend");
  setDatabase(database);
  return database;
}

async function start(): Promise<Database> {
  const database = wrapPglite(new PGlite());
  for (const statement of SCHEMA) await database.query(statement);
  return database;
}
