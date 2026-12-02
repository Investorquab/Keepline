import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface TokenInfo {
  address: `0x${string}`;
  decimals: number;
}

export interface EventConfig {
  event: string;
  track: string;
  deadlineUtc: string;
  /** The loops attribution tag appended to every transaction Keepline broadcasts itself. */
  attributionTag: string;
  /** The Altana agent smart wallet; Altana XP and the score tie to this address. */
  agentWallet: string;
  network: { name: string; chainId: number; rpc: string; explorer: string };
  altana: { keystore: `0x${string}`; relay: string };
  contracts: Record<string, `0x${string}`>;
  abapay: { baseUrl: string; x402Path: string; variationsPath: string; payTo: `0x${string}` };
  tokens: Record<string, TokenInfo>;
}

let cached: EventConfig | null = null;

export function loadConfig(): EventConfig {
  if (cached) return cached;
  const path = join(__dirname, "../../config/event.json");
  cached = JSON.parse(readFileSync(path, "utf8")) as EventConfig;
  // Env overrides for the few values that differ per machine/run.
  if (process.env.CELO_RPC_URL) cached.network.rpc = process.env.CELO_RPC_URL;
  if (process.env.ABAPAY_URL) cached.abapay.baseUrl = process.env.ABAPAY_URL;
  if (process.env.AGENT_WALLET) cached.agentWallet = process.env.AGENT_WALLET;
  return cached;
}

/** Resolve a token by symbol (case-insensitive). Throws if unknown. */
export function token(symbol: string): TokenInfo & { symbol: string } {
  const cfg = loadConfig();
  const key = Object.keys(cfg.tokens).find((k) => k.toLowerCase() === symbol.toLowerCase());
  if (!key) throw new Error(`Unknown token "${symbol}". Known: ${Object.keys(cfg.tokens).join(", ")}`);
  return { symbol: key, ...cfg.tokens[key] };
}

/** The AbaPay x402 endpoint URL. */
export function abapayX402Url(): string {
  const c = loadConfig();
  return `${c.abapay.baseUrl}${c.abapay.x402Path}`;
}

/** True when the agent wallet has been created (not the placeholder). */
export function agentWalletReady(): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(loadConfig().agentWallet);
}
