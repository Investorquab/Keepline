import { describe, it, expect } from "vitest";
import { canPay } from "../src/core/decision.js";
import type { Leash } from "../src/core/types.js";

const ABAPAY = "0x5df8aE2B963165b735B18Ca86B1ea448d2AA032C" as const;
const FUTURE = Math.floor(Date.now() / 1000) + 3600;

function leash(over: Partial<Leash> = {}): Leash {
  return {
    capUsd: "2",
    period: "week",
    allowlist: [ABAPAY],
    expiry: FUTURE,
    spentUsd: "0",
    ...over,
  };
}

describe("money gate (canPay)", () => {
  it("allows a within-cap, allow-listed, unexpired top-up", () => {
    expect(canPay(0.07, leash(), Math.floor(Date.now() / 1000))).toEqual({ ok: true });
  });

  it("refuses a non-positive amount", () => {
    expect(canPay(0, leash(), Math.floor(Date.now() / 1000)).ok).toBe(false);
  });

  it("refuses when over the remaining cap", () => {
    const d = canPay(1.5, leash({ capUsd: "2", spentUsd: "1" }), Math.floor(Date.now() / 1000));
    expect(d.ok).toBe(false);
    expect(d.ok === false && d.reason).toMatch(/over cap/);
  });

  it("refuses after expiry", () => {
    const d = canPay(0.07, leash({ expiry: Math.floor(Date.now() / 1000) - 10 }), Math.floor(Date.now() / 1000));
    expect(d.ok).toBe(false);
    expect(d.ok === false && d.reason).toMatch(/expired/);
  });

  it("refuses a payTo not on the allowlist", () => {
    const d = canPay(0.07, leash(), Math.floor(Date.now() / 1000), "0x000000000000000000000000000000000000dEaD");
    expect(d.ok).toBe(false);
    expect(d.ok === false && d.reason).toMatch(/allowlist/);
  });

  it("a refusal always wins: expired AND over cap still refuses", () => {
    const d = canPay(99, leash({ expiry: 1, spentUsd: "2" }), Math.floor(Date.now() / 1000));
    expect(d.ok).toBe(false);
  });
});
