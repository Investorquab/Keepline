import { loadConfig, token } from "./config.js";
import type { Beneficiary, BillCategory } from "./types.js";

/**
 * AbaPay bill building and read-only pricing. The bill body is exactly what
 * AbaPay's x402 endpoint expects; for a plan (data/cable/education) the price
 * comes from AbaPay's own plan list, so the agent can never pay a plan code with
 * a made-up amount.
 */

const CATEGORIES: BillCategory[] = ["AIRTIME", "DATA", "ELECTRICITY", "CABLE", "EDUCATION"];

export interface AbaPayPlan {
  code: string;
  name: string;
  naira: number;
}

/** Plans for a DATA / CABLE / EDUCATION service, e.g. "mtn-data", "dstv", "waec". */
export async function plans(serviceID: string): Promise<AbaPayPlan[]> {
  const c = loadConfig();
  const res = await fetch(`${c.abapay.baseUrl}${c.abapay.variationsPath}?serviceID=${encodeURIComponent(serviceID)}`);
  const data = await res.json().catch(() => null as any);
  const list = data?.content?.variations ?? data?.content?.varations;
  if (!res.ok || !Array.isArray(list)) throw new Error(`No plans found for "${serviceID}".`);
  return list.map((v: any) => ({ code: v.variation_code, name: v.name, naira: Number(v.variation_amount) }));
}

/** Build the AbaPay x402 bill body for a beneficiary. */
export async function buildBill(b: Beneficiary, walletAddress: string): Promise<Record<string, unknown>> {
  const category = b.category;
  if (!CATEGORIES.includes(category)) throw new Error(`category must be one of ${CATEGORIES.join(", ")}.`);
  if (!b.service) throw new Error("service is required, e.g. mtn, mtn-data, ikeja-electric, dstv.");
  if (!b.account) throw new Error("account is required: the phone, meter or smartcard number.");

  let amount = Number(b.naira);
  if (b.plan) {
    const p = (await plans(b.service)).find((x) => x.code === b.plan);
    if (!p) throw new Error(`"${b.plan}" is not a plan of ${b.service}.`);
    amount = p.naira;
  }
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("A naira amount (or a plan) is required.");

  // Operator for airtime/data ("mtn-data" → "MTN"); the provider itself otherwise.
  const network =
    category === "AIRTIME" || category === "DATA" ? b.service.split("-")[0].toUpperCase() : b.service.toUpperCase();
  const tok = token(b.token ?? process.env.TOKEN ?? "USDC").symbol;

  return {
    serviceID: b.service.toLowerCase(),
    serviceCategory: category,
    network,
    billersCode: String(b.account),
    nairaAmount: amount,
    token: tok,
    wallet_address: walletAddress,
    ...(b.plan ? { variation_code: b.plan } : {}),
    ...(b.phone ? { phone: String(b.phone) } : {}),
    ...(b.meterType ? { meter_account_type: b.meterType } : {}),
  };
}

export interface Quote {
  naira: number;
  usd: number;
  token: string;
  payTo: `0x${string}`;
}

/** The price of a top-up without paying: AbaPay's 402 challenge, read not answered. Read-only. */
export async function quote(b: Beneficiary, walletAddress = "0x000000000000000000000000000000000000dEaD"): Promise<Quote> {
  const c = loadConfig();
  const body = await buildBill(b, walletAddress);
  const tok = token(String(body.token));
  const res = await fetch(`${c.abapay.baseUrl}${c.abapay.x402Path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data: any = await res.json().catch(() => ({}));
  if (res.status !== 402) throw new Error(data.message || data.error || `Expected a 402 price, got HTTP ${res.status}.`);
  const asset = tok.address.toLowerCase();
  const chain = `eip155:${c.network.chainId}`;
  const offer = (data.accepts || []).find(
    (a: any) => a.network === chain && String(a.asset).toLowerCase() === asset,
  );
  if (!offer) throw new Error(`AbaPay offered no ${tok.symbol} price on ${c.network.name} for this bill.`);
  return {
    naira: Number(body.nairaAmount),
    usd: Number(offer.amount) / 10 ** tok.decimals,
    token: tok.symbol,
    payTo: (offer.payTo ?? c.abapay.payTo) as `0x${string}`,
  };
}
