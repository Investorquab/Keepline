import "../src/core/env.js";
import { quote } from "../src/core/abapay.js";
import type { Beneficiary } from "../src/core/types.js";

/**
 * Read-only price check - no key, no funds, no payment.
 *   npm run quote -- AIRTIME mtn 08031234567 100
 *   npm run quote -- DATA mtn-data 08031234567 --plan mtn-10mb-100
 */
const [category, service, account, nairaOrFlag, ...rest] = process.argv.slice(2);
if (!category || !service || !account) {
  console.error("usage: npm run quote -- <CATEGORY> <service> <account> [naira] [--plan CODE] [--token USDC|USDT|USAT]");
  process.exit(1);
}
const args = [nairaOrFlag, ...rest].filter(Boolean);
const planIdx = args.indexOf("--plan");
const tokenIdx = args.indexOf("--token");
const plan = planIdx >= 0 ? args[planIdx + 1] : undefined;
const tok = tokenIdx >= 0 ? args[tokenIdx + 1] : undefined;
const naira = nairaOrFlag && !nairaOrFlag.startsWith("--") ? Number(nairaOrFlag) : undefined;

const b: Beneficiary = {
  id: "quote",
  label: "quote",
  category: category.toUpperCase() as Beneficiary["category"],
  service,
  account,
  naira,
  plan,
  token: tok,
  schedule: "weekly",
};

quote(b)
  .then((q) => console.log(`₦${q.naira} ${service} → $${q.usd.toFixed(4)} ${q.token}  (payTo ${q.payTo})`))
  .catch((e) => {
    console.error("quote failed:", e.message);
    process.exit(1);
  });
