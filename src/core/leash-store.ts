import { readFileSync, writeFileSync, existsSync } from "node:fs";
import {
  signerFromPrivateKey,
  deserializeSession,
  serializeSession,
  type Session,
  type Wallet,
} from "@altananetwork/sdk";

/**
 * Local persistence for the agent wallet handle and the leashed session. Both
 * are git-ignored. The session is stored as its serialized form plus the
 * session key's private key, so a later process can rebuild it and pay.
 *
 * SECURITY: wallet.json holds the SESSION private key (not the owner key). It is
 * scoped by the on-chain leash (cap/allowlist/expiry) and revocable in one tx —
 * but still keep it only where the agent runs. The OWNER key never touches disk;
 * it comes from OWNER_PRIVATE_KEY in the environment.
 */
/** Resolved at call time so env overrides (and tests) take effect without re-importing. */
function file(): string {
  return process.env.KEEPLINE_WALLET ?? "wallet.json";
}

export interface LeashMeta {
  capToken: string;
  capAmount: string;
  period: "day" | "week" | "month";
  /** The real on-chain session expiry (unix seconds) recorded at grant time. */
  expirySec: number;
}

interface Stored {
  address: `0x${string}`;
  wallet: Wallet;
  session?: ReturnType<typeof serializeSession>;
  sessionKey?: `0x${string}`;
  leash?: LeashMeta;
}

export function ownerKey(): `0x${string}` {
  const k = process.env.OWNER_PRIVATE_KEY;
  if (!k || !/^0x[0-9a-fA-F]{64}$/.test(k))
    throw new Error("OWNER_PRIVATE_KEY must be a 0x-prefixed 32-byte hex key (set it in .env where the agent runs).");
  return k as `0x${string}`;
}

export function loadStore(): Stored | null {
  if (!existsSync(file())) return null;
  return JSON.parse(readFileSync(file(), "utf8")) as Stored;
}

export function saveStore(s: Stored): void {
  writeFileSync(file(), JSON.stringify(s, null, 2));
}

export function saveWallet(address: `0x${string}`, wallet: Wallet): void {
  const prev = loadStore();
  saveStore({ ...(prev ?? {}), address, wallet });
}

export function saveSession(session: Session, sessionKey: `0x${string}`, leash: LeashMeta): void {
  const s = loadStore();
  if (!s) throw new Error("no wallet saved yet — run: npm run wallet:create");
  saveStore({ ...s, session: serializeSession(session), sessionKey, leash });
}

/** The leash metadata recorded at grant time (real expiry/cap/period), if any. */
export function loadLeashMeta(): LeashMeta | null {
  return loadStore()?.leash ?? null;
}

/** Rebuild the leashed session from disk (needs the stored session key). */
export function loadSession(): { wallet: Wallet; session: Session } {
  const s = loadStore();
  if (!s?.session || !s.sessionKey) throw new Error("no leash granted yet — run: npm run grant:leash");
  const session = deserializeSession(s.session, signerFromPrivateKey(s.sessionKey));
  return { wallet: s.wallet, session };
}
