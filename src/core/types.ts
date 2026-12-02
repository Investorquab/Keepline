export type BillCategory = "AIRTIME" | "DATA" | "ELECTRICITY" | "CABLE" | "EDUCATION";
export type Schedule = "daily" | "weekly" | "monthly";

/** A person (or meter) the owner keeps topped up. The heart of Keepline. */
export interface Beneficiary {
  /** Short slug, e.g. "mum". */
  id: string;
  /** Human label, e.g. "Mum's MTN line". */
  label: string;
  category: BillCategory;
  /** AbaPay serviceID: "mtn", "mtn-data", "ikeja-electric", "dstv", "waec". */
  service: string;
  /** The phone / meter / smartcard number (AbaPay billersCode). */
  account: string;
  /** Naira amount (airtime / electricity). Omit when a plan sets the price. */
  naira?: number;
  /** AbaPay variation_code for data / cable / education plans. */
  plan?: string;
  /** Stablecoin to pay in: USDC (default), USDT or USAT. */
  token?: string;
  /** Receipt phone for electricity / cable. */
  phone?: string;
  meterType?: "prepaid" | "postpaid";
  /** Optional per-beneficiary spend cap (USD) over the schedule period, on top of the global leash. */
  weeklyCapUsd?: number;
  /** Recurring cadence of the autopilot. */
  schedule: Schedule;
  /** ISO time the scheduler should next top this beneficiary up. */
  nextRunIso?: string;
  paused?: boolean;
}

/** The on-chain leash the owner grants the agent (mirrors the Altana session). */
export interface Leash {
  /** Spend cap per period, USD. */
  capUsd: string;
  period: "day" | "week" | "month";
  /** Addresses the agent may call/pay (AbaPay payTo + stablecoins). */
  allowlist: `0x${string}`[];
  /** Unix seconds. */
  expiry: number;
  /** USD already spent this period (from receipts). */
  spentUsd: string;
}

export type Decision = { ok: true } | { ok: false; reason: string };
