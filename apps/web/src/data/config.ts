/**
 * Chain config mirrored from /config/event.json (source of truth). Kept as a
 * typed constant so the static dashboard has no build-time coupling to the
 * engine and works on any host. Celo mainnet (42220) only.
 */
export const CHAIN = {
  name: "celo-mainnet",
  chainId: 42220,
  rpc: "https://forno.celo.org",
  explorer: "https://celoscan.io",
} as const;

/** ERC-8021 attribution tag appended to every transaction Keepline broadcasts. */
export const ATTRIBUTION_TAG = "celo_f5886810da35";

export const CONTRACTS = {
  erc8004Identity: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432",
  abapayPayTo: "0x5df8aE2B963165b735B18Ca86B1ea448d2AA032C",
} as const;

/** Celo-mainnet stablecoins Keepline pays in (all 6 decimals). */
export const TOKENS: Record<string, `0x${string}`> = {
  USDC: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
  USDT: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
  USAT: "0xD2ab3C9A02DBBAB236BfEC45D1d755DF4267F771",
};

export const BRAND = {
  green: "#0c4433",
  greenDeep: "#06231a",
  lime: "#a6e039",
  limeBright: "#dbf75f",
  mint: "#9fd3b9",
  cream: "#f3fae6",
  repo: "https://github.com/Investorquab/keepline",
} as const;

export function explorerTx(hash: string): string {
  return `${CHAIN.explorer}/tx/${hash}`;
}
export function explorerAddr(addr: string): string {
  return `${CHAIN.explorer}/address/${addr}`;
}

/**
 * Where the dashboard reaches the running agent. The buttons call this API
 * (see scripts/serve.ts); when it is not running the static state.json is shown
 * read-only and the buttons explain how to start it. Override with ?agent=URL.
 */
export function agentBase(): string | null {
  const q = new URLSearchParams(location.search).get("agent");
  if (q) return q.replace(/\/$/, "");
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return "http://localhost:8787";
  return null;
}
