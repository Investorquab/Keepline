import type { Beneficiary, Decision, Schedule } from "./types.js";
import { loadReceipts } from "./receipts.js";

/**
 * Per-beneficiary spend caps — a limit on each person on top of the global
 * leash. "Mum gets at most $3 of airtime a week" even if the shared $10/week
 * cap has room. Spend is read from the receipts tagged with the beneficiary id.
 */
const PERIOD_MS: Record<Schedule, number> = {
  daily: 864e5,
  weekly: 7 * 864e5,
  monthly: 30 * 864e5,
};

/** USD already spent on a beneficiary within its schedule period. */
export function beneficiarySpentUsd(id: string, schedule: Schedule, now: number = Date.now()): number {
  const since = now - PERIOD_MS[schedule];
  return loadReceipts()
    .filter(
      (r) =>
        r.kind === "payment" &&
        r.usd &&
        (r.meta as { beneficiary?: string } | undefined)?.beneficiary === id &&
        new Date(r.tsIso).getTime() > since,
    )
    .reduce((s, r) => s + Number(r.usd), 0);
}

/** Refuse if this top-up would push the beneficiary over its own cap. */
export function checkBeneficiaryCap(b: Beneficiary, usdAmount: number, now: number = Date.now()): Decision {
  if (b.weeklyCapUsd == null) return { ok: true };
  const spent = beneficiarySpentUsd(b.id, b.schedule, now);
  const remaining = b.weeklyCapUsd - spent;
  if (usdAmount > remaining)
    return {
      ok: false,
      reason: `over ${b.label}'s own cap: $${usdAmount.toFixed(2)} > $${remaining.toFixed(2)} left of $${b.weeklyCapUsd} this ${b.schedule}`,
    };
  return { ok: true };
}
