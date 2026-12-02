import "../src/core/env.js";
import { getBeneficiary } from "../src/core/beneficiaries.js";
import { loadConfig } from "../src/core/config.js";

/**
 * Print the shareable sponsor link + the agent wallet for a beneficiary, so
 * family/friends can chip in USDC toward their top-ups.
 *   npm run sponsor-link -- mum [dashboardUrl]
 */
const id = process.argv[2];
const dash = process.argv[3] ?? "https://<your-dashboard>";
if (!id) {
  console.error("usage: npm run sponsor-link -- <beneficiaryId> [dashboardUrl]");
  process.exit(1);
}
const b = getBeneficiary(id);
if (!b) throw new Error(`unknown beneficiary "${id}"`);
const c = loadConfig();
console.log(`Sponsor ${b.label}:`);
console.log(`  share link: ${dash.replace(/\/$/, "")}/?sponsor=${id}`);
console.log(`  agent wallet (USDC on Celo): ${c.agentWallet || "(run: npm run wallet:create)"}`);
