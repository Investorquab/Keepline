import "../src/core/env.js";
import { registerErc8004Agent, signerFromPrivateKey } from "@altananetwork/sdk";
import { CELO } from "@altananetwork/sdk";
import { ownerKey, loadStore } from "../src/core/leash-store.js";
import { loadConfig } from "../src/core/config.js";
import { recordReceipt, explorerTx } from "../src/core/receipts.js";

/**
 * Register the agent's ERC-8004 identity on the Altana wallet. Admin-only (the
 * identity NFT is minted to the wallet; the ERC-8004 registry is not on the
 * session allowlist, so this uses the owner signer). The identity record is a
 * self-contained data: URI - no hosting needed.
 *   OWNER_PRIVATE_KEY=0x… npm run register:8004
 */
const store = loadStore();
if (!store) throw new Error("no wallet yet - run: npm run wallet:create");
const c = loadConfig();

const record = {
  name: "Keepline",
  description:
    "Keeps the people you support topped up automatically - airtime, data, electricity, cable - via AbaPay (x402 on Celo), from a revocable Altana session-key wallet.",
  url: "https://github.com/", // set to the repo URL at submission
  chain: "celo",
  chainId: c.network.chainId,
};
const agentUri = `data:application/json;base64,${Buffer.from(JSON.stringify(record)).toString("base64")}`;

const res: any = await registerErc8004Agent(
  store.wallet,
  signerFromPrivateKey(ownerKey()),
  { agentUri },
  { network: CELO } as any,
);
const txHash = res?.transactionHash ?? res?.txHash;
recordReceipt({
  id: `8004-${Date.now()}`,
  kind: "register",
  tsIso: new Date().toISOString(),
  summary: `ERC-8004 identity registered${res?.agentId ? " (#" + res.agentId + ")" : ""}`,
  txHash,
  explorer: txHash ? explorerTx(txHash) : undefined,
  tagged: true,
});
console.log("ERC-8004 registered.", res?.agentId ? "agentId #" + res.agentId : "", txHash ? explorerTx(txHash) : "");
