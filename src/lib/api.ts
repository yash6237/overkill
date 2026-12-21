export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; message: string };

/** Our API always explains failures in words, so callers can show `message` as it is. */
export async function postJson<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    return response.ok
      ? { ok: true, data: data as T }
      : { ok: false, error: data.error ?? "error", message: data.message ?? "Please try again." };
  } catch {
    return {
      ok: false,
      error: "network",
      message: "We could not reach the server. Check your connection and try again.",
    };
  }
}
