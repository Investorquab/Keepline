/**
 * Access rules for the agent API (serve.ts), extracted so they can be tested
 * (audit F-1). Money actions require a shared token; CORS is reflected only to
 * localhost origins.
 */

/** CORS headers for a request origin — empty (no CORS) for any non-localhost origin. */
export function corsFor(origin: string | undefined): Record<string, string> {
  const ok = !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return ok
    ? {
        "Access-Control-Allow-Origin": origin ?? "*",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type,x-keepline-token",
      }
    : {};
}

export type AuthResult = { ok: true } | { ok: false; code: number; error: string };

/** Authorize a money action: refuse unless a token is configured AND matches. */
export function authorizeAction(configuredToken: string, presented: string | undefined): AuthResult {
  if (!configuredToken)
    return { ok: false, code: 503, error: "Set KEEPLINE_API_TOKEN to enable top-up/freeze from the dashboard." };
  if (presented !== configuredToken) return { ok: false, code: 401, error: "bad or missing token" };
  return { ok: true };
}
