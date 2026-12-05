import "server-only";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(message: string, status = 400) {
  return json({ error: message }, status);
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<Partial<T>> {
  try {
    const data = await req.json();
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

/** Wraps a handler so a database outage becomes a readable 503, not a stack trace. */
/** Thrown when .env is missing a required value; its message is shown to the user. */
export class ConfigError extends Error {}

export function safe<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      console.error(err);
      if (err instanceof ConfigError) return fail(err.message, 500);
      return fail("The scoreboard can't reach its database right now. Try again in a moment.", 503);
    }
  };
}
