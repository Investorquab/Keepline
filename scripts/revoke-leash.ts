import "../src/core/env.js";
import { revokeLeash } from "../src/core/altana.js";
import { ownerKey, loadSession } from "../src/core/leash-store.js";
import { recordReceipt, explorerTx } from "../src/core/receipts.js";
import { notifyOwner } from "../src/core/notify.js";

/**
 * "Freeze everyone": revoke the session on every chain in one tx. The agent can
 * no longer pay anyone. Admin-only.
 *   OWNER_PRIVATE_KEY=0x… npm run revoke:leash
 */
const { wallet, session } = loadSession();
const res: any = await revokeLeash(ownerKey(), wallet, session);
const txHash = res?.transactionHash ?? res?.txHash;
recordReceipt({
  id: `revoke-${Date.now()}`,
  kind: "leash",
  tsIso: new Date().toISOString(),
  summary: "Froze everyone — session revoked",
  txHash,
  explorer: txHash ? explorerTx(txHash) : undefined,
  tagged: true,
});
const link = txHash ? explorerTx(txHash) : "(no tx hash returned)";
console.log("Frozen. Session revoked.", link);
await notifyOwner(`🧊 *Frozen.* The agent can no longer top up anyone.\n${link}`);
