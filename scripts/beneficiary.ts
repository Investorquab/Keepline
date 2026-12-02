import "../src/core/env.js";
import {
  addBeneficiary,
  loadBeneficiaries,
  removeBeneficiary,
  updateBeneficiary,
} from "../src/core/beneficiaries.js";
import type { Beneficiary } from "../src/core/types.js";

/**
 * Manage the people you keep topped up.
 *   npm run beneficiary -- list
 *   npm run beneficiary -- add <id> <CATEGORY> <service> <account> <naira|--plan CODE> [weekly|daily|monthly] [--label "…"] [--token USDC] [--phone N] [--meter prepaid|postpaid]
 *   npm run beneficiary -- pause <id> | resume <id> | remove <id>
 */
const [cmd, ...rest] = process.argv.slice(2);

function flag(name: string): string | undefined {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] : undefined;
}

switch (cmd) {
  case "list": {
    const all = loadBeneficiaries();
    if (!all.length) { console.log("(no beneficiaries yet)"); break; }
    for (const b of all)
      console.log(`${b.paused ? "⏸" : "▶"} ${b.id.padEnd(10)} ${b.label.padEnd(20)} ${b.category}/${b.service} ${b.account} ${b.plan ?? "₦" + b.naira} ${b.schedule} next=${b.nextRunIso?.slice(0, 10) ?? "-"}`);
    break;
  }
  case "add": {
    const [id, category, service, account, amountOrPlan, schedule] = rest;
    if (!id || !category || !service || !account) {
      console.error("usage: add <id> <CATEGORY> <service> <account> <naira|--plan CODE> [schedule]");
      process.exit(1);
    }
    const plan = flag("--plan");
    const naira = amountOrPlan && !amountOrPlan.startsWith("--") ? Number(amountOrPlan) : undefined;
    const b: Beneficiary = {
      id,
      label: flag("--label") ?? id,
      category: category.toUpperCase() as Beneficiary["category"],
      service,
      account,
      naira,
      plan,
      token: flag("--token"),
      phone: flag("--phone"),
      meterType: flag("--meter") as Beneficiary["meterType"],
      weeklyCapUsd: flag("--cap") ? Number(flag("--cap")) : undefined,
      schedule: (schedule && !schedule.startsWith("--") ? schedule : "weekly") as Beneficiary["schedule"],
    };
    addBeneficiary(b);
    console.log(`added ${b.label} (${b.id}) — next top-up ${b.nextRunIso}`);
    break;
  }
  case "pause": updateBeneficiary(rest[0], { paused: true }); console.log("paused", rest[0]); break;
  case "resume": updateBeneficiary(rest[0], { paused: false }); console.log("resumed", rest[0]); break;
  case "remove": console.log(removeBeneficiary(rest[0]) ? "removed " + rest[0] : "not found"); break;
  default:
    console.error("commands: list | add | pause | resume | remove");
    process.exit(1);
}
