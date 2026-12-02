import "../src/core/env.js";
import { loadConfig, agentWalletReady } from "../src/core/config.js";
import { agentRunway } from "../src/core/balance.js";
import { currentLeash } from "../src/core/leash-params.js";
import { loadBeneficiaries } from "../src/core/beneficiaries.js";

/** Health check: wallet, balances, runway, leash, beneficiaries. Read-only. */
const c = loadConfig();
console.log("Keepline doctor —", c.network.name);
console.log("agent wallet:", agentWalletReady() ? c.agentWallet : "(not set — run: npm run wallet:create)");

if (agentWalletReady()) {
  const r = await agentRunway();
  console.log(`balance: $${r.balanceUsd}  (${Object.entries(r.byToken).map(([s, v]) => `${v} ${s}`).join(", ")})`);
  console.log(`runway: ~${r.topupsLeft} top-ups left (avg $${r.avgTopupUsd})`);
}

const leash = currentLeash();
const remaining = (Number(leash.capUsd) - Number(leash.spentUsd)).toFixed(2);
const exp = new Date(leash.expiry * 1000);
console.log(`leash: $${leash.capUsd}/${leash.period} cap · $${remaining} left · expires ${exp.toISOString()}`);
console.log(`beneficiaries: ${loadBeneficiaries().length}`);
