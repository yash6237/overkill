import "server-only";
import { env } from "./env";
import { SCHEMA } from "./schema";

export type Row = Record<string, unknown>;

export interface Database {
  query<T extends Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

export class DatabaseUnavailableError extends Error {
  override name = "DatabaseUnavailableError";
}

/**
 * Kept on globalThis because Next.js loads this module separately for pages and for API routes.
 * Two PGlite instances on one folder do not see each other's writes.
 */
const shared = globalThis as typeof globalThis & { overkillDatabase?: Promise<Database> };

/**
 * Neon over HTTP in production. Locally, PGlite: real Postgres compiled to WebAssembly, so
 * development and tests run the same SQL without anyone installing a database.
 */
export function getDatabase(): Promise<Database> {
  shared.overkillDatabase ??= connect().catch((error: unknown) => {
    shared.overkillDatabase = undefined; // Let the next request retry instead of caching the failure.
    throw error;
  });
  return shared.overkillDatabase;
}

/** Lets tests supply their own database. */
export function setDatabase(database: Database | undefined): void {
  shared.overkillDatabase = database ? Promise.resolve(database) : undefined;
}

async function connect(): Promise<Database> {
  const database = env.databaseUrl ? await connectNeon(env.databaseUrl) : await connectLocal();
  for (const statement of SCHEMA) await database.query(statement);
  return database;
}

async function connectNeon(url: string): Promise<Database> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return {
    query: async <T extends Row>(text: string, params: unknown[] = []) =>
      (await sql.query(text, params)) as T[],
  };
}

async function connectLocal(): Promise<Database> {
  if (env.isProduction) throw new DatabaseUnavailableError("DATABASE_URL is not set");
  const [{ PGlite }, { mkdir }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("node:fs/promises"),
  ]);
  // PGlite creates its own folder but not the parent, which a fresh clone does not have.
  await mkdir(".data", { recursive: true });
  return wrapPglite(new PGlite(".data/postgres"));
}

interface PgliteLike {
  query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

export function wrapPglite(client: PgliteLike): Database {
  return {
    query: async <T extends Row>(text: string, params: unknown[] = []) =>
      (await client.query<T>(text, params)).rows,
  };
}
