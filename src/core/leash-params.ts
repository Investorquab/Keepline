import { loadConfig } from "./config.js";
import type { Leash } from "./types.js";
import { loadReceipts } from "./receipts.js";

/**
 * The leash the owner grants the agent: the allowlist is exactly the contracts
 * the agent may touch to pay AbaPay — AbaPay's x402 payTo and the stablecoins it
 * may spend. Nothing else can be called.
 */
export function defaultAllowlist(): `0x${string}`[] {
  const c = loadConfig();
  return [c.abapay.payTo, c.tokens.USDC.address, c.tokens.USDT.address, c.tokens.USAT.address];
}

export interface LeashParams {
  capToken: string;
  capAmount: string;
  period: "day" | "week" | "month";
  ttlDays: number;
}

export const DEFAULT_LEASH: LeashParams = {
  capToken: "USDC",
  capAmount: "10",
  period: "week",
  ttlDays: 30,
};

/** Build the in-code Leash view (for the money gate) from params + receipts this period. */
export function currentLeash(p: LeashParams = DEFAULT_LEASH): Leash {
  const now = Date.now();
  const periodMs = { day: 864e5, week: 7 * 864e5, month: 30 * 864e5 }[p.period];
  const spent = loadReceipts()
    .filter((r) => r.kind === "payment" && r.usd && new Date(r.tsIso).getTime() > now - periodMs)
    .reduce((s, r) => s + Number(r.usd), 0);
  return {
    capUsd: p.capAmount,
    period: p.period,
    allowlist: defaultAllowlist(),
    expiry: Math.floor(now / 1000) + p.ttlDays * 86400,
    spentUsd: spent.toFixed(4),
  };
}
