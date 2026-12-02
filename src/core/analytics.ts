import { loadReceipts } from "./receipts.js";
import { loadBeneficiaries } from "./beneficiaries.js";

/** Spend analytics over the receipts log: totals, per person, per category, this week. */
export interface Analytics {
  totalUsd: string;
  count: number;
  thisWeekUsd: string;
  thisWeekCount: number;
  perBeneficiary: { id: string; label: string; usd: string; count: number }[];
  perCategory: { category: string; usd: string; count: number }[];
}

export function analytics(now: number = Date.now()): Analytics {
  const paid = loadReceipts().filter((r) => r.kind === "payment" && r.usd && !r.summary.toLowerCase().includes("fail"));
  const labels = new Map(loadBeneficiaries().map((b) => [b.id, { label: b.label, category: b.category }]));
  const weekAgo = now - 7 * 864e5;

  const byBen = new Map<string, { usd: number; count: number }>();
  const byCat = new Map<string, { usd: number; count: number }>();
  let total = 0;
  let weekUsd = 0;
  let weekCount = 0;

  for (const r of paid) {
    const usd = Number(r.usd);
    const id = (r.meta as { beneficiary?: string } | undefined)?.beneficiary ?? "unknown";
    const cat = labels.get(id)?.category ?? "other";
    total += usd;
    const b = byBen.get(id) ?? { usd: 0, count: 0 };
    b.usd += usd; b.count += 1; byBen.set(id, b);
    const c = byCat.get(cat) ?? { usd: 0, count: 0 };
    c.usd += usd; c.count += 1; byCat.set(cat, c);
    if (new Date(r.tsIso).getTime() > weekAgo) { weekUsd += usd; weekCount += 1; }
  }

  return {
    totalUsd: total.toFixed(2),
    count: paid.length,
    thisWeekUsd: weekUsd.toFixed(2),
    thisWeekCount: weekCount,
    perBeneficiary: [...byBen.entries()]
      .map(([id, v]) => ({ id, label: labels.get(id)?.label ?? id, usd: v.usd.toFixed(2), count: v.count }))
      .sort((a, b) => Number(b.usd) - Number(a.usd)),
    perCategory: [...byCat.entries()]
      .map(([category, v]) => ({ category, usd: v.usd.toFixed(2), count: v.count }))
      .sort((a, b) => Number(b.usd) - Number(a.usd)),
  };
}
