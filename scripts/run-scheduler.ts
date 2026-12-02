import "../src/core/env.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { dueBeneficiaries } from "../src/core/beneficiaries.js";
import { agentRunway } from "../src/core/balance.js";
import { notifyOwner } from "../src/core/notify.js";

const run = promisify(execFile);
const LOW_BALANCE_USD = Number(process.env.KEEPLINE_LOW_BALANCE_USD ?? 1);

/**
 * The autopilot: pay every beneficiary whose weekly (or daily/monthly) turn is
 * due, each through the same gated topup path. Run once, or on a loop:
 *   npm run run:scheduler            # one pass
 *   npm run run:scheduler -- --loop  # keep running, checking every 10 min
 * In production, prefer a cron / systemd timer calling the one-pass form.
 */
const loop = process.argv.includes("--loop");
const INTERVAL_MS = 10 * 60 * 1000;

let warnedLow = false;

async function pass() {
  const due = dueBeneficiaries();
  if (!due.length) {
    console.log(new Date().toISOString(), "nothing due");
    return;
  }
  // Auto-pause: don't attempt top-ups once the wallet is too low to cover one.
  const runway = await agentRunway().catch(() => null);
  if (runway && Number(runway.balanceUsd) < LOW_BALANCE_USD) {
    console.warn(new Date().toISOString(), `paused: balance $${runway.balanceUsd} below floor $${LOW_BALANCE_USD}`);
    if (!warnedLow) {
      await notifyOwner(`⚠️ *Keepline paused* — balance $${runway.balanceUsd} is below $${LOW_BALANCE_USD}. Top up the agent wallet to resume.`);
      warnedLow = true;
    }
    return;
  }
  warnedLow = false;
  for (const b of due) {
    console.log(new Date().toISOString(), "topping up", b.id);
    try {
      const { stdout } = await run("npx", ["tsx", "scripts/topup-now.ts", b.id], { timeout: 180_000 });
      process.stdout.write(stdout);
    } catch (e: any) {
      console.error("  failed", b.id, ":", String(e.stderr ?? e.message).slice(0, 300));
    }
  }
}

if (loop) {
  console.log("scheduler running; Ctrl-C to stop");
  // eslint-disable-next-line no-constant-condition
  for (;;) {
    await pass();
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }
} else {
  await pass();
}
