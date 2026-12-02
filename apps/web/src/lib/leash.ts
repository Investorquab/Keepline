import { signerFromPrivateKey, serializeSession, deserializeSession, type Session } from "@altananetwork/sdk";
import { generatePrivateKey } from "viem/accounts";
import { keeplineClient, currentWallet } from "./wallet";
import { CONTRACTS, TOKENS } from "../data/config";

/**
 * The user's leash — a session key they grant (signed by their passkey), scoped
 * on-chain to a USDC spend cap, an allowlist (AbaPay + the stablecoins) and an
 * expiry. Granting is the wallet's first on-chain action, so it also registers
 * the wallet in the KeyStore (making it recoverable on other devices).
 *
 * The session key is low-privilege by design (capped/allow-listed/expiring,
 * revocable in one tx). We keep it locally for now; later it is handed to the
 * shared executor for unattended runs.
 */
const LS = "keepline.leash";

export interface SavedLeash {
  wallet: `0x${string}`;
  capUsd: string;
  period: "week" | "month";
  expirySec: number;
  txHash?: string;
  session: ReturnType<typeof serializeSession>;
  sessionKey: `0x${string}`;
}

/** The addresses the session may touch: AbaPay's x402 payTo + the stablecoins. */
export function allowlist(): `0x${string}`[] {
  return [CONTRACTS.abapayPayTo as `0x${string}`, TOKENS.USDC, TOKENS.USDT, TOKENS.USAT];
}

export function savedLeash(): SavedLeash | null {
  try {
    const raw = localStorage.getItem(LS);
    return raw ? (JSON.parse(raw) as SavedLeash) : null;
  } catch {
    return null;
  }
}

/** Grant the leash from the user's wallet (prompts the passkey). Returns the tx + session. */
export async function grantLeash(capUsd: string, period: "week" | "month", ttlDays: number): Promise<SavedLeash> {
  const u = currentWallet();
  if (!u) throw new Error("No wallet unlocked.");
  const client = keeplineClient();
  const sessionKey = generatePrivateKey();
  const expirySec = Math.floor(Date.now() / 1000) + ttlDays * 86400;
  const limit = BigInt(Math.round(Number(capUsd) * 1e6)); // USDC 6dp

  const result: any = await client.grantSession({
    wallet: u.wallet,
    signer: u.signer,
    sessionSigner: signerFromPrivateKey(sessionKey),
    permissions: {
      calls: allowlist().map((to) => ({ to })),
      spend: [{ token: TOKENS.USDC, limit, period }],
    },
    expiry: expirySec,
  } as Parameters<typeof client.grantSession>[0]);

  const session: Session = result.session ?? result;
  const saved: SavedLeash = {
    wallet: u.address,
    capUsd,
    period,
    expirySec,
    txHash: result.transactionHash ?? result.txHash,
    session: serializeSession(session),
    sessionKey,
  };
  localStorage.setItem(LS, JSON.stringify(saved));
  return saved;
}

/** Revoke the leash — "freeze everyone" (prompts the passkey). */
export async function revokeLeash(): Promise<string | undefined> {
  const u = currentWallet();
  const saved = savedLeash();
  if (!u || !saved) throw new Error("No active leash.");
  const client = keeplineClient();
  const session = deserializeSession(saved.session, signerFromPrivateKey(saved.sessionKey));
  const result: any = await client.revokeSession({ wallet: u.wallet, signer: u.signer, session } as Parameters<typeof client.revokeSession>[0]);
  localStorage.removeItem(LS);
  return result?.transactionHash ?? result?.txHash;
}
