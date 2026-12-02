import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { Server } from "node:http";
import { buildServer } from "../scripts/serve.js";

/** HTTP round-trip test of the agent API: read is open, money actions need the token. */
let server: Server;
let base: string;

beforeAll(async () => {
  server = buildServer();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  base = `http://127.0.0.1:${port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

describe("agent API (serve)", () => {
  it("GET /state returns the dashboard state as JSON", async () => {
    const r = await fetch(`${base}/state`);
    expect(r.status).toBe(200);
    const s = await r.json();
    expect(s).toHaveProperty("leash");
    expect(s).toHaveProperty("beneficiaries");
  });

  it("POST /freeze is refused with 503 when no token is configured", async () => {
    delete process.env.KEEPLINE_API_TOKEN;
    const r = await fetch(`${base}/freeze`, { method: "POST" });
    expect(r.status).toBe(503);
  });

  it("POST /freeze is refused with 401 for a wrong token", async () => {
    process.env.KEEPLINE_API_TOKEN = "right-token";
    const r = await fetch(`${base}/freeze`, { method: "POST", headers: { "x-keepline-token": "wrong" } });
    expect(r.status).toBe(401);
    delete process.env.KEEPLINE_API_TOKEN;
  });

  it("unknown routes 404", async () => {
    const r = await fetch(`${base}/nope`);
    expect(r.status).toBe(404);
  });
});
