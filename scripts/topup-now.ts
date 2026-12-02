import "../src/core/env.js";
import { getBeneficiary, loadBeneficiaries, updateBeneficiary, nextRun } from "../src/core/beneficiaries.js";
import { buildBill, quote } from "../src/core/abapay.js";
import { payAbaPayFromSession } from "../src/core/altana.js";
import { loadSession } from "../src/core/leash-store.js";
import { canPay } from "../src/core/decision.js";
import { checkBeneficiaryCap } from "../src/core/caps.js";
import { currentLeash } from "../src/core/leash-params.js";
import { recordReceipt, explorerTx } from "../src/core/receipts.js";
import { notifyOwner } from "../src/core/notify.js";

/**
 * Top up one beneficiary now, from the leashed session. The money gate
 * (cap/allowlist/expiry) and a hard MAX_USD guard run before anything is signed.
 *   npm run topup -- <beneficiaryId>
 */
const id = process.argv[2];
if (!id) {
  console.error("usage: npm run topup -- <beneficiaryId>");
  console.error("known:", loadBeneficiaries().map((b) => b.id).join(", ") || "(none - add with: npm run beneficiary -- add …)");
  process.exit(1);
}
const b = getBeneficiary(id);
if (!b) throw new Error(`unknown beneficiary "${id}"`);

const maxUsd = Number(process.env.MAX_USD ?? 2);
const { wallet, session } = loadSession();

// 1) Price (read-only), using the real agent wallet address.
const q = await quote(b, wallet.address);
console.log(`${b.label}: ₦${q.naira} → $${q.usd.toFixed(4)} ${q.token} (payTo ${q.payTo})`);

// 2) Gate before signing.
const gate = canPay(q.usd, currentLeash(), Math.floor(Date.now() / 1000), q.payTo);
if (!gate.ok) {
  console.error("refused:", gate.reason);
  process.exit(2);
}
const benGate = checkBeneficiaryCap(b, q.usd);
if (!benGate.ok) {
  console.error("refused:", benGate.reason);
  process.exit(2);
}
if (q.usd > maxUsd) {
  console.error(`refused: $${q.usd.toFixed(4)} over hard MAX_USD=$${maxUsd}. Nothing paid.`);
  process.exit(2);
}

// 3) Pay via the leash.
const billBody = await buildBill(b, wallet.address);
const res = await payAbaPayFromSession(session, billBody);
const body: any = await res.json().catch(() => ({}));
const txHash = body.tx_hash ?? body.txHash ?? undefined;
const ok = res.ok && body.success !== false;

recordReceipt({
  id: `${b.id}-${Date.now()}`,
  kind: "payment",
  tsIso: new Date().toISOString(),
  summary: `${ok ? "Topped up" : "Top-up failed for"} ${b.label} (₦${q.naira} ${b.service})`,
  txHash,
  explorer: txHash ? explorerTx(txHash) : undefined,
  usd: q.usd.toFixed(4),
  rail: "x402",
  meta: { status: body.status ?? res.status, request_id: body.request_id, beneficiary: b.id },
});

if (ok) {
  updateBeneficiary(b.id, { nextRunIso: nextRun(b.schedule, new Date()).toISOString() });
  const link = txHash ? explorerTx(txHash) : "(status " + (body.status ?? res.status) + ")";
  console.log(`✓ Topped up ${b.label}.`, link);
  await notifyOwner(`✓ Topped up *${b.label}* - ₦${q.naira} ${b.service} · $${q.usd.toFixed(2)}\n${link}`);
} else {
  const msg = `✗ Failed: HTTP ${res.status} ${body.message ?? body.error ?? ""}`;
  console.error(msg);
  await notifyOwner(`✗ Top-up failed for *${b.label}*: ${body.message ?? body.error ?? res.status}`);
  process.exit(3);
}
