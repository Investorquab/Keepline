import "../src/core/env.js";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { buildState } from "../src/core/state.js";

/**
 * The agent API behind the dashboard. The dashboard's "Top up now" and "Freeze
 * everyone" buttons POST here; each runs the SAME gated CLI action, so the money
 * gate, the hard cap and the on-chain leash all still apply. Run it where the
 * owner key lives.
 *   OWNER_PRIVATE_KEY=0x… npm run serve        # http://localhost:8787
 */
const run = promisify(execFile);
const PORT = Number(process.env.PORT ?? 8787);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

async function cli(args: string[]) {
  const { stdout } = await run("npx", ["tsx", ...args], { timeout: 180_000, env: process.env });
  return stdout;
}

createServer(async (req, res) => {
  const send = (code: number, body: unknown) =>
    res.writeHead(code, { "Content-Type": "application/json", ...cors }).end(JSON.stringify(body));
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();

  try {
    const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
    if (req.method === "GET" && url.pathname === "/state") return send(200, buildState());

    if (req.method === "POST") {
      const topup = url.pathname.match(/^\/topup\/([a-z0-9-]+)$/);
      if (topup) return send(200, { ok: true, out: await cli(["scripts/topup-now.ts", topup[1]]) });
      if (url.pathname === "/freeze") return send(200, { ok: true, out: await cli(["scripts/revoke-leash.ts"]) });
    }
    send(404, { ok: false, error: "not found" });
  } catch (e: any) {
    send(500, { ok: false, error: String(e.stderr ?? e.message).slice(0, 800) });
  }
}).listen(PORT, () => console.log(`Keepline agent API on http://localhost:${PORT}`));
