import "../src/core/env.js";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { buildState } from "../src/core/state.js";
import { corsFor, authorizeAction } from "../src/core/api-guard.js";

/**
 * The agent API behind the dashboard. The dashboard's "Top up now" and "Freeze
 * everyone" buttons POST here; each runs the SAME gated CLI action, so the money
 * gate, the hard cap and the on-chain leash all still apply. Run it where the
 * owner key lives.
 *   OWNER_PRIVATE_KEY=0x… KEEPLINE_API_TOKEN=$(openssl rand -hex 16) npm run serve
 * then open the dashboard with  ?agent=http://localhost:8787&token=<that token>
 *
 * Hardened (audit F-1): binds 127.0.0.1 only; money actions (POST) require the
 * shared token; CORS is reflected only to localhost origins.
 */
const run = promisify(execFile);
const PORT = Number(process.env.PORT ?? 8787);
const HOST = "127.0.0.1";

async function cli(args: string[]) {
  const { stdout } = await run("npx", ["tsx", ...args], { timeout: 180_000, env: process.env });
  return stdout;
}

/** Build the agent-API server (does not listen). The token is read per-request so tests can set it. */
export function buildServer() {
  return createServer(async (req, res) => {
    const token = process.env.KEEPLINE_API_TOKEN ?? "";
    const allowedOrigins = (process.env.KEEPLINE_ALLOWED_ORIGIN ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = corsFor(req.headers.origin, allowedOrigins);
    const send = (code: number, body: unknown) =>
      res.writeHead(code, { "Content-Type": "application/json", ...cors }).end(JSON.stringify(body));
    if (req.method === "OPTIONS") return res.writeHead(204, cors).end();

    try {
      const url = new URL(req.url ?? "/", `http://${HOST}:${PORT}`);
      if (req.method === "GET" && url.pathname === "/state") return send(200, buildState());

      if (req.method === "POST") {
        // Money actions require the shared token (secure by default: no token set ⇒ refuse).
        const auth = authorizeAction(token, req.headers["x-keepline-token"] as string | undefined);
        if (!auth.ok) return send(auth.code, { ok: false, error: auth.error });

        const topup = url.pathname.match(/^\/topup\/([a-z0-9-]+)$/);
        if (topup) return send(200, { ok: true, out: await cli(["scripts/topup-now.ts", topup[1]]) });
        if (url.pathname === "/freeze") return send(200, { ok: true, out: await cli(["scripts/revoke-leash.ts"]) });
      }
      send(404, { ok: false, error: "not found" });
    } catch (e: any) {
      send(500, { ok: false, error: String(e.stderr ?? e.message).slice(0, 800) });
    }
  });
}

// Run directly (npm run serve), but not when imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildServer().listen(PORT, HOST, () =>
    console.log(
      `Keepline agent API on http://${HOST}:${PORT}  (token ${process.env.KEEPLINE_API_TOKEN ? "required" : "NOT SET - POST disabled"})`,
    ),
  );
}
