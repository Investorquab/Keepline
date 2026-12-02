import { loadConfig } from "./config.js";
import { loadBeneficiaries } from "./beneficiaries.js";
import { loadReceipts, type Receipt } from "./receipts.js";
import { currentLeash, DEFAULT_LEASH, type LeashParams } from "./leash-params.js";
import { loadStore } from "./leash-store.js";
import { avgTopupUsd } from "./balance.js";
import { analytics, type Analytics } from "./analytics.js";
import type { Beneficiary } from "./types.js";

/**
 * The dashboard state — a single JSON the web app reads. Assembled from the real
 * beneficiary store and receipts log plus the config, so the feed shows genuine
 * on-chain receipts (Celoscan links) and the leash shows genuine params. Written
 * to apps/web/public/state.json by export-state, and served live by serve.ts.
 */

export interface AllowlistEntry {
  label: string;
  address: `0x${string}`;
  kind: string;
}
export interface FeedItem {
  id: string;
  kind: Receipt["kind"];
  title: string;
  detail?: string;
  usd?: string;
  txHash?: string;
  explorer?: string;
  tagged?: boolean;
  status: "confirmed" | "failed" | "demo";
  tsIso: string;
}
export interface DashboardState {
  generatedIso: string;
  agentWallet: string;
  attributionTag: string;
  chain: { name: string; chainId: number; explorer: string };
  erc8004: { agentId?: number; registerTx?: string };
  leash: {
    capUsd: string;
    period: string;
    spentUsd: string;
    expiry: number;
    status: "active" | "revoked" | "ungranted";
    allowlist: AllowlistEntry[];
  };
  runway: { avgTopupUsd: string };
  analytics: Analytics;
  beneficiaries: (Beneficiary & { amountLabel: string })[];
  feed: FeedItem[];
}

function allowlist(): AllowlistEntry[] {
  const c = loadConfig();
  return [
    { label: "AbaPay (x402 payTo)", address: c.abapay.payTo, kind: "bill payer" },
    { label: "USDC", address: c.tokens.USDC.address, kind: "stablecoin" },
    { label: "USDT", address: c.tokens.USDT.address, kind: "stablecoin" },
    { label: "USAT", address: c.tokens.USAT.address, kind: "stablecoin" },
  ];
}

function leashStatus(): "active" | "revoked" | "ungranted" {
  const s = loadStore();
  if (!s?.session) return "ungranted";
  // A revoke is recorded as a leash receipt; if the latest leash event is a revoke, we are frozen.
  const last = loadReceipts().find((r) => r.kind === "leash");
  if (last && /froze|revok/i.test(last.summary)) return "revoked";
  return "active";
}

export function buildState(p: LeashParams = DEFAULT_LEASH): DashboardState {
  const c = loadConfig();
  const leash = currentLeash(p);
  const feed: FeedItem[] = loadReceipts().map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.summary,
    usd: r.usd,
    txHash: r.txHash,
    explorer: r.explorer,
    tagged: r.tagged,
    status: r.txHash ? "confirmed" : r.summary.toLowerCase().includes("fail") ? "failed" : "demo",
    tsIso: r.tsIso,
  }));
  return {
    generatedIso: new Date().toISOString(),
    agentWallet: c.agentWallet,
    attributionTag: c.attributionTag,
    chain: { name: c.network.name, chainId: c.network.chainId, explorer: c.network.explorer },
    erc8004: {},
    leash: {
      capUsd: leash.capUsd,
      period: leash.period,
      spentUsd: leash.spentUsd,
      expiry: leash.expiry,
      status: leashStatus(),
      allowlist: allowlist(),
    },
    runway: { avgTopupUsd: avgTopupUsd().toFixed(4) },
    analytics: analytics(),
    beneficiaries: loadBeneficiaries().map((b) => ({
      ...b,
      amountLabel: b.plan ? b.plan : `₦${b.naira}`,
    })),
    feed,
  };
}
