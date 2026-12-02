import {
  createClient,
  CELO,
  signerFromPrivateKey,
  approveSignatureChecker,
  fetchWithX402,
  accountHasKey,
  type Session,
  type Wallet,
} from "@altananetwork/sdk";
import { createPublicClient, http } from "viem";
import { generatePrivateKey } from "viem/accounts";
import { loadConfig, token, abapayX402Url } from "./config.js";

/**
 * The leash: a non-custodial Altana smart-agentic wallet on Celo. The owner
 * (admin key) creates the wallet and grants the agent a SESSION key scoped to a
 * spend cap, a contract allowlist and an expiry - all enforced on-chain by the
 * Altana account contract, not by our code - and can revoke it in one tx.
 *
 * Admin actions (createAgentWallet, grantLeash, revokeLeash) need the owner's
 * key, so they run where that key lives (the owner's machine / VPS). Paying and
 * verifying need only the session / a public read.
 */
export function leashClient() {
  return createClient({ chains: [CELO] });
}

/** Create the agent's Altana smart wallet. Admin-only. Returns the wallet (and its generated signer if none supplied). */
export async function createAgentWallet(adminPrivateKey: `0x${string}`) {
  const client = leashClient();
  const signer = signerFromPrivateKey(adminPrivateKey);
  return client.createWallet({ signer });
}

export interface GrantLeashInput {
  /** Owner admin key - from env where the agent runs; never committed. */
  adminPrivateKey: `0x${string}`;
  /** An existing wallet handle, or omit to create one. */
  wallet?: Wallet;
  /** Addresses the session may call: AbaPay payTo + the stablecoins it may spend. */
  allowlist: `0x${string}`[];
  /** Spend-cap token symbol (e.g. "USDC") and human cap per period. */
  capToken: string;
  capAmount: string;
  period: "day" | "week" | "month";
  /** Session lifetime in seconds from now. */
  ttlSec: number;
}

/**
 * Create (or reuse) the agent wallet and grant it a scoped session. Admin-only.
 * Generates the session key here and returns it so the agent process can
 * persist and rebuild the session (see leash-store). Also approves the spend-cap
 * token as the x402 signature checker, which AbaPay's EIP-3009 "exact" rail
 * needs from a smart-account session key.
 */
export async function grantLeash(
  input: GrantLeashInput,
): Promise<{ wallet: Wallet; session: Session; sessionKey: `0x${string}`; expirySec: number }> {
  const client = leashClient();
  const signer = signerFromPrivateKey(input.adminPrivateKey);
  const wallet = input.wallet ?? (await client.createWallet({ signer }));
  const cap = token(input.capToken);
  const sessionKey = generatePrivateKey();
  const expirySec = Math.floor(Date.now() / 1000) + input.ttlSec;
  const { toBaseUnits } = await import("./amounts.js");
  const session = await client.grantSession({
    wallet,
    signer,
    sessionSigner: signerFromPrivateKey(sessionKey),
    permissions: {
      calls: input.allowlist.map((to) => ({ to })),
      spend: [
        {
          token: cap.address,
          limit: toBaseUnits(input.capAmount, cap.decimals),
          period: input.period,
        },
      ],
    },
    expiry: expirySec,
  } as Parameters<typeof client.grantSession>[0]);

  // Authorize the stablecoin as the EIP-3009 signature checker for this session.
  await approveSignatureChecker(wallet, signer, { session, checker: cap.address }, { network: CELO });

  return { wallet, session, sessionKey, expirySec };
}

/**
 * Pay AbaPay's x402 endpoint from the leashed session key. The POST body is the
 * bill AbaPay expects; fetchWithX402 reads the 402, picks a payable requirement,
 * enforces the session spend cap, signs with the session key and retries.
 *
 * AbaPay offers only the EIP-3009 "exact" scheme on Celo, which from a smart
 * account validates via ERC-1271 - reliable with Circle USDC (FiatTokenV2_2).
 * The session must have approved the token as a signature checker first
 * (see prepareLeashForX402 / the grant script). Default token: USDC.
 */
export async function payAbaPayFromSession(session: Session, billBody: Record<string, unknown>): Promise<Response> {
  return fetchWithX402(
    session,
    abapayX402Url(),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(billBody),
    },
    { preferRail: "eip3009", chainId: loadConfig().network.chainId },
  );
}

/** Revoke the session on every chain in one transaction. Admin-only. */
export async function revokeLeash(
  adminPrivateKey: `0x${string}`,
  wallet: Wallet,
  session: Session,
): Promise<unknown> {
  const client = leashClient();
  const signer = signerFromPrivateKey(adminPrivateKey);
  return client.revokeSession({ wallet, signer, session } as Parameters<typeof client.revokeSession>[0]);
}

/** Read-only: does `keyHash` still hold authority on `wallet`? Plain eth_call. */
export async function verifyAuthority(
  wallet: `0x${string}`,
  keyHash: `0x${string}`,
): Promise<boolean> {
  const pc = createPublicClient({ transport: http(loadConfig().network.rpc) });
  return accountHasKey(pc as never, wallet, keyHash);
}

export const KEYSTORE_ADDRESS = loadConfig().altana.keystore;
