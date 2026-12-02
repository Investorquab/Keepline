/** Mirrors src/core/state.ts DashboardState (the state.json the agent writes). */
export interface AllowlistEntry {
  label: string;
  address: `0x${string}`;
  kind: string;
}
export interface FeedItem {
  id: string;
  kind: "convert" | "payment" | "register" | "leash";
  title: string;
  detail?: string;
  usd?: string;
  txHash?: string;
  explorer?: string;
  tagged?: boolean;
  status: "confirmed" | "failed" | "demo";
  tsIso: string;
}
export interface BeneficiaryView {
  id: string;
  label: string;
  category: string;
  service: string;
  account: string;
  amountLabel: string;
  schedule: string;
  nextRunIso?: string;
  paused?: boolean;
  weeklyCapUsd?: number;
}
export interface Analytics {
  totalUsd: string;
  count: number;
  thisWeekUsd: string;
  thisWeekCount: number;
  perBeneficiary: { id: string; label: string; usd: string; count: number }[];
  perCategory: { category: string; usd: string; count: number }[];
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
  runway?: { avgTopupUsd: string };
  analytics?: Analytics;
  beneficiaries: BeneficiaryView[];
  feed: FeedItem[];
}
