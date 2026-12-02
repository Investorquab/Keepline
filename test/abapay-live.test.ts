import { describe, it, expect } from "vitest";
import { quote } from "../src/core/abapay.js";
import type { Beneficiary } from "../src/core/types.js";

/**
 * Live read-only check against AbaPay's x402 price endpoint. Opt-in (needs
 * network to agents.abapays.com), so `npm test` stays deterministic offline:
 *   KEEPLINE_LIVE=1 npm test
 */
const live = process.env.KEEPLINE_LIVE === "1";
const b: Beneficiary = { id: "q", label: "q", category: "AIRTIME", service: "mtn", account: "08031234567", naira: 100, schedule: "weekly" };

describe.skipIf(!live)("AbaPay live quote", () => {
  it("returns a positive USD price for ₦100 MTN airtime, in USDC, on Celo", async () => {
    const q = await quote(b);
    expect(q.naira).toBe(100);
    expect(q.token).toBe("USDC");
    expect(q.usd).toBeGreaterThan(0);
    expect(q.usd).toBeLessThan(1);
    expect(q.payTo).toMatch(/^0x[a-fA-F0-9]{40}$/);
  }, 30_000);
});
