import "../src/core/env.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { parseCommand, isAuthorizedChat, HELP_TEXT } from "../src/core/telegram.js";
import { buildState } from "../src/core/state.js";
import { loadBeneficiaries } from "../src/core/beneficiaries.js";
import { agentRunway } from "../src/core/balance.js";

/**
 * Control Keepline from Telegram: /status, /list, /topup <id>, /freeze. Only the
 * owner chat (TELEGRAM_CHAT_ID) may command it; each action runs the SAME gated
 * CLI, so the money gate and the on-chain leash still bind. Run where the owner
 * key lives:
 *   TELEGRAM_BOT_TOKEN=… TELEGRAM_CHAT_ID=… OWNER_PRIVATE_KEY=0x… npm run bot
 */
const run = promisify(execFile);
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const OWNER_CHAT = process.env.TELEGRAM_CHAT_ID;
if (!TOKEN || !OWNER_CHAT) throw new Error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env.");
const API = `https://api.telegram.org/bot${TOKEN}`;

async function send(chatId: number | string, text: string) {
  await fetch(`${API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown", disable_web_page_preview: true }),
  });
}
async function cli(args: string[]): Promise<string> {
  const { stdout } = await run("npx", ["tsx", ...args], { timeout: 180_000, env: process.env });
  return stdout.trim();
}

async function handle(chatId: number, text: string) {
  if (!isAuthorizedChat(chatId, OWNER_CHAT)) {
    await send(chatId, "Not authorized.");
    return;
  }
  const c = parseCommand(text);
  try {
    if (c.cmd === "help") return void (await send(chatId, HELP_TEXT));
    if (c.cmd === "status") {
      const s = buildState();
      const r = await agentRunway().catch(() => null);
      const remaining = (Number(s.leash.capUsd) - Number(s.leash.spentUsd)).toFixed(2);
      return void (await send(
        chatId,
        `🔗 *Leash:* ${s.leash.status}\n*Cap:* $${s.leash.capUsd}/${s.leash.period} · $${remaining} left\n*Beneficiaries:* ${s.beneficiaries.length}` +
          (r ? `\n*Balance:* $${r.balanceUsd} · ~${r.topupsLeft} top-ups left` : ""),
      ));
    }
    if (c.cmd === "list") {
      const list = loadBeneficiaries()
        .map((b) => `${b.paused ? "⏸" : "▶"} \`${b.id}\` ${b.label} — ${b.plan ?? "₦" + b.naira} ${b.schedule}`)
        .join("\n");
      return void (await send(chatId, list || "No beneficiaries yet."));
    }
    if (c.cmd === "topup") return void (await send(chatId, "⏳ topping up…\n" + (await cli(["scripts/topup-now.ts", c.id]))));
    if (c.cmd === "freeze") return void (await send(chatId, "🧊 " + (await cli(["scripts/revoke-leash.ts"]))));
    await send(chatId, "Unknown command.\n" + HELP_TEXT);
  } catch (e: any) {
    await send(chatId, "✗ " + String(e.stderr ?? e.message).slice(0, 500));
  }
}

async function main() {
  console.log("Keepline Telegram bot running (long-poll). Ctrl-C to stop.");
  let offset = 0;
  // eslint-disable-next-line no-constant-condition
  for (;;) {
    try {
      const res = await fetch(`${API}/getUpdates?timeout=30&offset=${offset}`);
      const data: any = await res.json();
      for (const u of data.result ?? []) {
        offset = u.update_id + 1;
        const msg = u.message ?? u.edited_message;
        if (msg?.text) await handle(msg.chat.id, msg.text);
      }
    } catch (e: any) {
      console.error("poll error:", e.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}
main();
