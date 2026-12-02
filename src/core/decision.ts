import type { Leash, Decision } from "./types.js";
import { loadConfig } from "./config.js";

/**
 * The money gate. Rules in code decide whether a top-up may proceed — a model
 * never does, and a refusal always wins. These mirror the Altana session limits
 * (which also enforce them on-chain); checking here first gives a clear reason
 * and avoids a wasted, reverting transaction.
 *
 * `payTo` is AbaPay's x402 receiving address; it must be on the leash allowlist.
 */
export function canPay(
  usdAmount: number,
  leash: Leash,
  nowSec: number,
  payTo: `0x${string}` = loadConfig().abapay.payTo,
): Decision {
  if (!(usdAmount > 0)) return { ok: false, reason: `amount must be positive (${usdAmount})` };

  if (nowSec >= leash.expiry)
    return { ok: false, reason: `leash expired at ${new Date(leash.expiry * 1000).toISOString()}` };

  const remaining = Number(leash.capUsd) - Number(leash.spentUsd);
  if (usdAmount > remaining)
    return {
      ok: false,
      reason: `over cap: $${usdAmount} > $${remaining.toFixed(2)} remaining this ${leash.period}`,
    };

  const allowed = leash.allowlist.map((a) => a.toLowerCase());
  if (!allowed.includes(payTo.toLowerCase()))
    return { ok: false, reason: `AbaPay payTo ${payTo} not on the allowlist` };

  return { ok: true };
}
