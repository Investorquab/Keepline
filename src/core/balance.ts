import { createPublicClient, http, erc20Abi, formatUnits } from "viem";
import { celo } from "viem/chains";
import { loadConfig } from "./config.js";
import { loadReceipts } from "./receipts.js";

/**
 * The agent wallet's stablecoin balances and a runway estimate — how many more
 * top-ups it can make before it runs dry. All read-only (no keys, no spend).
 */
function pc() {
  return createPublicClient({ chain: celo, transport: http(loadConfig().network.rpc) });
}

export interface Runway {
  balanceUsd: string;
  byToken: Record<string, string>;
  /** Average USD per past top-up (falls back to $0.50 if no history). */
  avgTopupUsd: string;
  topupsLeft: number;
}

/** Read the agent wallet's USDC/USDT/USAT balances. */
export async function agentBalances(wallet?: string): Promise<Record<string, number>> {
  const c = loadConfig();
  const addr = (wallet ?? c.agentWallet) as `0x${string}`;
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) return {};
  const client = pc();
  const out: Record<string, number> = {};
  for (const [sym, t] of Object.entries(c.tokens)) {
    try {
      const raw = (await client.readContract({
        address: t.address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [addr],
      })) as bigint;
      out[sym] = Number(formatUnits(raw, t.decimals));
    } catch {
      /* skip unreachable token */
    }
  }
  return out;
}

/** Average USD per top-up from the receipts log (payments only). */
export function avgTopupUsd(): number {
  const paid = loadReceipts().filter((r) => r.kind === "payment" && r.usd);
  if (!paid.length) return 0.5;
  return paid.reduce((s, r) => s + Number(r.usd), 0) / paid.length;
}

/** Runway: total stablecoin balance and how many more top-ups it affords. */
export async function agentRunway(wallet?: string): Promise<Runway> {
  const balances = await agentBalances(wallet);
  const byToken: Record<string, string> = {};
  let total = 0;
  for (const [sym, v] of Object.entries(balances)) {
    byToken[sym] = v.toFixed(4);
    total += v; // all three are USD-pegged, 1:1 for an estimate
  }
  const avg = avgTopupUsd();
  return {
    balanceUsd: total.toFixed(2),
    byToken,
    avgTopupUsd: avg.toFixed(4),
    topupsLeft: avg > 0 ? Math.floor(total / avg) : 0,
  };
}
