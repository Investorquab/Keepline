import "../src/core/env.js";
import { analytics } from "../src/core/analytics.js";

/** Spend summary from the receipts log. Read-only. */
const a = analytics();
console.log(`Total delivered: $${a.totalUsd} across ${a.count} top-ups  ·  this week: $${a.thisWeekUsd} (${a.thisWeekCount})`);
console.log("\nPer beneficiary:");
for (const b of a.perBeneficiary) console.log(`  ${b.label.padEnd(22)} $${b.usd}  (${b.count})`);
console.log("\nPer category:");
for (const c of a.perCategory) console.log(`  ${c.category.padEnd(14)} $${c.usd}  (${c.count})`);
