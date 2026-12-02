import { CHAIN, TOKENS } from "../data/config";

/**
 * Sponsor links. Anyone can help keep a beneficiary topped up by sending USDC
 * to the Keepline agent wallet on Celo. We build an EIP-681 payment URI (which
 * wallets turn into a prefilled transfer) and a shareable dashboard link.
 */

/** EIP-681 transfer request: USDC → agent wallet on Celo. `amount` is a human USD string. */
export function eip681(agentWallet: string, amount?: string): string {
  const base = `ethereum:${TOKENS.USDC}@${CHAIN.chainId}/transfer?address=${agentWallet}`;
  if (!amount) return base;
  const units = BigInt(Math.round(Number(amount) * 1e6)); // USDC 6 dp
  return `${base}&uint256=${units.toString()}`;
}

/** A shareable link that opens the dashboard focused on sponsoring one beneficiary. */
export function sponsorLink(beneficiaryId: string): string {
  const u = new URL(location.href);
  u.search = `?sponsor=${encodeURIComponent(beneficiaryId)}`;
  u.hash = "";
  return u.toString();
}

/** The beneficiary id the page is focused on, if any (?sponsor=mum). */
export function sponsorTarget(): string | null {
  return new URLSearchParams(location.search).get("sponsor");
}
