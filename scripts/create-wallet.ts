import "../src/core/env.js";
import { createAgentWallet } from "../src/core/altana.js";
import { ownerKey, saveWallet } from "../src/core/leash-store.js";

/**
 * Create the agent's Altana smart wallet (counterfactual - no on-chain tx yet).
 * Prints the address to fund with ~$5–10 USDC on Celo, and saves the handle.
 *   OWNER_PRIVATE_KEY=0x… npm run wallet:create
 */
const wallet = await createAgentWallet(ownerKey());
saveWallet(wallet.address as `0x${string}`, wallet);
console.log("Agent Altana wallet:", wallet.address);
console.log("→ Fund it with ~$5–10 USDC on Celo, then: npm run grant:leash");
console.log("→ Put this in .env as AGENT_WALLET and in config/event.json's agentWallet (it earns Altana XP).");
