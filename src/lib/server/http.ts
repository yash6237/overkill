import "server-only";
import type { z } from "zod";

/** Well above any valid request. Stops us parsing megabytes of junk. */
const MAX_BODY_BYTES = 32_000;

export function failure(status: number, error: string, message: string): Response {
  return Response.json({ error, message }, { status });
}

export async function readBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.infer<Schema> | null> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Turns an unexpected error, usually the database, into a response the page can act on. */
export function guarded(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handler(request);
    } catch (error) {
      console.error(new URL(request.url).pathname, error);
      return failure(503, "unavailable", "Our server is having trouble. Please try again shortly.");
    }
  };
}
