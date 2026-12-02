import type { DashboardState } from "./types";
import { ATTRIBUTION_TAG, CHAIN, CONTRACTS } from "./config";

/**
 * Fallback state shown ONLY when neither the running agent nor a generated
 * state.json is available (e.g. a first look before any real run). Every feed
 * item here is badged "demo" and carries no tx hash, so nothing can be mistaken
 * for a real receipt. Real runs replace this entirely via state.json.
 */
const now = Math.floor(Date.now() / 1000);

export const SEED_STATE: DashboardState = {
  generatedIso: new Date().toISOString(),
  agentWallet: "",
  attributionTag: ATTRIBUTION_TAG,
  chain: { name: CHAIN.name, chainId: CHAIN.chainId, explorer: CHAIN.explorer },
  erc8004: {},
  leash: {
    capUsd: "10.00",
    period: "week",
    spentUsd: "1.18",
    expiry: now + 6 * 86400,
    status: "active",
    allowlist: [
      { label: "AbaPay (x402 payTo)", address: CONTRACTS.abapayPayTo, kind: "bill payer" },
      { label: "USDC", address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C", kind: "stablecoin" },
      { label: "USDT", address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e", kind: "stablecoin" },
      { label: "USAT", address: "0xD2ab3C9A02DBBAB236BfEC45D1d755DF4267F771", kind: "stablecoin" },
    ],
  },
  beneficiaries: [
    { id: "mum", label: "Mum's MTN line", category: "AIRTIME", service: "mtn", account: "0803•••4567", amountLabel: "₦500", schedule: "weekly", nextRunIso: new Date(Date.now() + 5 * 86400_000).toISOString() },
    { id: "shop", label: "Shop prepaid meter", category: "ELECTRICITY", service: "ikeja-electric", account: "4501•••5678", amountLabel: "₦1000", schedule: "weekly", nextRunIso: new Date(Date.now() + 2 * 86400_000).toISOString() },
  ],
  feed: [
    {
      id: "demo-1",
      kind: "payment",
      title: "Topped up Mum's MTN line (₦500 airtime)",
      detail: "Money gate ✓ cap · allowlist · expiry → x402 from the leashed session",
      usd: "0.37",
      status: "demo",
      tsIso: new Date(Date.now() - 2 * 3600_000).toISOString(),
    },
    {
      id: "demo-2",
      kind: "payment",
      title: "Topped up Shop prepaid meter (₦1000 electricity)",
      detail: "Scheduled autopilot run - paid AbaPay via x402, under the cap",
      usd: "0.81",
      status: "demo",
      tsIso: new Date(Date.now() - 26 * 3600_000).toISOString(),
    },
    {
      id: "demo-3",
      kind: "leash",
      title: "Leash granted - $10/week cap · AbaPay + stablecoins allowlist",
      detail: "Owner key authorised a scoped session key; expiry in 6 days",
      status: "demo",
      tsIso: new Date(Date.now() - 27 * 3600_000).toISOString(),
    },
  ],
};
