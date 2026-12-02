/**
 * Access rules for the agent API (serve.ts), extracted so they can be tested
 * (audit F-1). Money actions require a shared token; CORS is reflected only to
 * localhost origins.
 */

/**
 * CORS headers for a request origin. Localhost is always allowed (local demo);
 * a hosted dashboard origin (e.g. the Vercel URL) is allowed when passed in
 * `allowed` - set KEEPLINE_ALLOWED_ORIGIN on the agent to your dashboard URL.
 * Any other origin gets no CORS headers.
 */
export function corsFor(origin: string | undefined, allowed: string[] = []): Record<string, string> {
  const isLocal = !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const isAllowed = !!origin && allowed.map((a) => a.replace(/\/$/, "")).includes(origin.replace(/\/$/, ""));
  return isLocal || isAllowed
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
