import { createClient, CELO, type Wallet, type Session } from "@altananetwork/sdk";

/**
 * The user's own Altana wallet - created and operated in their browser with a
 * passkey (WebAuthn). Non-custodial: the key never leaves their device, and we
 * never see it. The wallet address is remembered locally; the signer is
 * re-derived on demand with the passkey (recoverFromPasskey), so nothing secret
 * is stored.
 */

const LS_ADDR = "keepline.wallet.address";
const LS_NAME = "keepline.wallet.name";

export function keeplineClient() {
  return createClient({ chains: [CELO] });
}

export interface UnlockedWallet {
  wallet: Wallet;
  address: `0x${string}`;
  // The PasskeySigner, kept only in memory for this tab.
  signer: unknown;
}

let current: UnlockedWallet | null = null;

export function savedAddress(): string | null {
  return localStorage.getItem(LS_ADDR);
}
export function savedName(): string {
  return localStorage.getItem(LS_NAME) ?? "Keepline";
}
export function currentWallet(): UnlockedWallet | null {
  return current;
}

/** Create a brand-new passkey wallet (prompts the OS passkey UI). */
export async function createWallet(name: string): Promise<UnlockedWallet> {
  const res = await keeplineClient().createPasskeyWallet({ name });
  const u: UnlockedWallet = { wallet: res, address: res.address as `0x${string}`, signer: res.signer };
  localStorage.setItem(LS_ADDR, u.address);
  localStorage.setItem(LS_NAME, name);
  current = u;
  return u;
}

/** Unlock the existing wallet on this device (prompts the passkey). */
export async function unlockWallet(): Promise<UnlockedWallet> {
  const res = await keeplineClient().recoverFromPasskey();
  const u: UnlockedWallet = { wallet: res, address: res.address as `0x${string}`, signer: res.signer };
  localStorage.setItem(LS_ADDR, u.address);
  current = u;
  return u;
}

export function forgetWallet() {
  current = null;
  localStorage.removeItem(LS_ADDR);
  localStorage.removeItem(LS_NAME);
}

export type { Wallet, Session };
