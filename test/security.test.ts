import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { corsFor, authorizeAction } from "../src/core/api-guard.js";
import { canPay } from "../src/core/decision.js";
import { currentLeash } from "../src/core/leash-params.js";

/** Regression tests for the internal audit findings. */

describe("F-1: agent API access control", () => {
  it("refuses money actions when no token is configured (secure by default)", () => {
    const r = authorizeAction("", "anything");
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.code).toBe(503);
  });
  it("refuses a wrong/absent token", () => {
    expect(authorizeAction("secret", "wrong").ok).toBe(false);
    expect(authorizeAction("secret", undefined).ok).toBe(false);
  });
  it("allows the correct token", () => {
    expect(authorizeAction("secret", "secret")).toEqual({ ok: true });
  });
  it("CORS is granted to localhost origins", () => {
    expect(corsFor("http://localhost:5173")["Access-Control-Allow-Origin"]).toBe("http://localhost:5173");
    expect(corsFor("http://127.0.0.1:4599")["Access-Control-Allow-Origin"]).toBe("http://127.0.0.1:4599");
    expect(corsFor("https://evil.example.com")["Access-Control-Allow-Origin"]).toBeUndefined();
  });
  it("CORS is granted to a configured hosted origin, trailing slash ignored", () => {
    const allowed = ["https://keepline.vercel.app"];
    expect(corsFor("https://keepline.vercel.app", allowed)["Access-Control-Allow-Origin"]).toBe("https://keepline.vercel.app");
    expect(corsFor("https://keepline.vercel.app/", allowed)["Access-Control-Allow-Origin"]).toBe("https://keepline.vercel.app/");
    expect(corsFor("https://someone-else.vercel.app", allowed)["Access-Control-Allow-Origin"]).toBeUndefined();
  });
});

describe("F-2: the money gate honours the REAL granted expiry", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "keepline-sec-"));
    process.env.KEEPLINE_WALLET = join(dir, "wallet.json");
    process.env.KEEPLINE_BENEFICIARIES = join(dir, "b.json");
    // receipts default to ./receipts.json in cwd; ensure the period spend reads empty by pointing cwd state away is not needed here.
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("currentLeash uses the persisted expiry, and canPay refuses once expired", () => {
    const pastExpiry = Math.floor(Date.now() / 1000) - 60;
    writeFileSync(
      process.env.KEEPLINE_WALLET!,
      JSON.stringify({
        address: "0x0000000000000000000000000000000000000001",
        wallet: {},
        leash: { capToken: "USDC", capAmount: "10", period: "week", expirySec: pastExpiry },
      }),
    );
    const leash = currentLeash();
    expect(leash.expiry).toBe(pastExpiry); // not a fresh +30d recomputation
    const d = canPay(0.05, leash, Math.floor(Date.now() / 1000));
    expect(d.ok).toBe(false);
    expect(d.ok === false && d.reason).toMatch(/expired/);
  });

  it("an active persisted leash still allows a within-cap top-up", () => {
    const future = Math.floor(Date.now() / 1000) + 7 * 86400;
    writeFileSync(
      process.env.KEEPLINE_WALLET!,
      JSON.stringify({
        address: "0x0000000000000000000000000000000000000001",
        wallet: {},
        leash: { capToken: "USDC", capAmount: "10", period: "week", expirySec: future },
      }),
    );
    const leash = currentLeash();
    expect(leash.expiry).toBe(future);
    expect(canPay(0.05, leash, Math.floor(Date.now() / 1000))).toEqual({ ok: true });
  });
});
