import "../src/core/env.js";
import { grantLeash } from "../src/core/altana.js";
import { ownerKey, loadStore, saveSession } from "../src/core/leash-store.js";
import { defaultAllowlist, DEFAULT_LEASH } from "../src/core/leash-params.js";

/**
 * Grant the agent a leashed session: spend cap + allowlist (AbaPay payTo + the
 * stablecoins) + expiry, all enforced on-chain, and approve the stablecoin as
 * the x402 signature checker. Admin-only.
 *   OWNER_PRIVATE_KEY=0x… npm run grant:leash -- [capUSD] [day|week|month] [ttlDays]
 */
const [capAmount, period, ttlDays] = process.argv.slice(2);
const p = {
  ...DEFAULT_LEASH,
  ...(capAmount ? { capAmount } : {}),
  ...(period ? { period: period as typeof DEFAULT_LEASH.period } : {}),
  ...(ttlDays ? { ttlDays: Number(ttlDays) } : {}),
};
const stored = loadStore();

const { wallet, session, sessionKey, expirySec } = await grantLeash({
  adminPrivateKey: ownerKey(),
  wallet: stored?.wallet,
  allowlist: defaultAllowlist(),
  capToken: p.capToken,
  capAmount: p.capAmount,
  period: p.period,
  ttlSec: p.ttlDays * 86400,
});
saveSession(session, sessionKey, { capToken: p.capToken, capAmount: p.capAmount, period: p.period, expirySec });
console.log(`Leash granted on ${wallet.address}:`);
console.log(`  cap     $${p.capAmount} ${p.capToken} per ${p.period}`);
console.log(`  allow   ${defaultAllowlist().join(", ")}`);
console.log(`  expiry  ${new Date((Math.floor(Date.now() / 1000) + p.ttlDays * 86400) * 1000).toISOString()}`);
console.log("→ Pay a beneficiary: npm run topup -- <id>   ·   Freeze everyone: npm run revoke:leash");
