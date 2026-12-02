import { createPublicClient, http, parseAbi } from "viem";
import { celo } from "viem/chains";
import { CHAIN, CONTRACTS } from "../data/config";

/**
 * Read-only chain access for the dashboard. Every call is a plain eth_call
 * against Celo mainnet — no keys, no spend — safe in any viewer's browser.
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

/** Current mainnet block — a small "we really are on-chain" liveness proof. */
export async function readBlock(): Promise<bigint | null> {
  try {
    return await publicClient().getBlockNumber();
  } catch {
    return null;
  }
}
