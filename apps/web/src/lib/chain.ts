import { createPublicClient, http, parseAbi, erc20Abi, formatUnits } from "viem";
import { celo } from "viem/chains";
import { CHAIN, CONTRACTS, TOKENS } from "../data/config";

/**
 * Read-only chain access for the dashboard. Every call is a plain eth_call
 * against Celo mainnet - no keys, no spend - safe in any viewer's browser.
 */
export function publicClient() {
  return createPublicClient({ chain: celo, transport: http(CHAIN.rpc) });
}

const IDENTITY_ABI = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
]);

/** Does the agent wallet hold an ERC-8004 identity NFT? (0 = not yet registered.) */
export async function readRegistered(wallet?: string): Promise<boolean | null> {
  if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) return null;
  try {
    const n = await publicClient().readContract({
      address: CONTRACTS.erc8004Identity,
      abi: IDENTITY_ABI,
      functionName: "balanceOf",
      args: [wallet as `0x${string}`],
    });
    return n > 0n;
  } catch {
    return null;
  }
}

export interface BalanceInfo {
  /** Total of the stablecoins - what actually pays bills over x402. */
  balanceUsd: number;
  byToken: Record<string, number>;
  /** Native CELO balance (gas), for display. */
  celo: number;
}

/** Read the wallet's stablecoin (USDC/USDT/USAT) and native CELO balances. Read-only. */
export async function readBalances(wallet?: string): Promise<BalanceInfo | null> {
  if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) return null;
  try {
    const client = publicClient();
    const byToken: Record<string, number> = {};
    let total = 0;
    for (const [sym, addr] of Object.entries(TOKENS)) {
      const raw = (await client.readContract({
        address: addr,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [wallet as `0x${string}`],
      })) as bigint;
      const v = Number(formatUnits(raw, 6));
      byToken[sym] = v;
      total += v;
    }
    let celo = 0;
    try {
      const native = await client.getBalance({ address: wallet as `0x${string}` });
      celo = Number(formatUnits(native, 18));
    } catch {
      /* ignore native read failure */
    }
    return { balanceUsd: total, byToken, celo };
  } catch {
    return null;
  }
}

/** Current mainnet block - a small "we really are on-chain" liveness proof. */
export async function readBlock(): Promise<bigint | null> {
  try {
    return await publicClient().getBlockNumber();
  } catch {
    return null;
  }
}

const TRANSFER_EVENT = parseAbi([
  "event Transfer(address indexed from, address indexed to, uint256 value)",
]);

/** Best-effort: USDC received by the agent wallet recently (sponsor contributions). */
export async function readIncomingUsd(wallet?: string, lookback = 20000n): Promise<number | null> {
  if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) return null;
  try {
    const client = publicClient();
    const head = await client.getBlockNumber();
    const logs = await client.getLogs({
      address: TOKENS.USDC,
      event: TRANSFER_EVENT[0],
      args: { to: wallet as `0x${string}` },
      fromBlock: head > lookback ? head - lookback : 0n,
      toBlock: head,
    });
    const total = logs.reduce((s, l) => s + Number(formatUnits((l.args as { value: bigint }).value, 6)), 0);
    return total;
  } catch {
    return null;
  }
}
