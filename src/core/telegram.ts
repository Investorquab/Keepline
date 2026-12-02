/**
 * Telegram helpers - pure parsing/authorization logic, extracted so it can be
 * tested without the network. The bot (scripts/telegram-bot.ts) and the
 * notifier (notify.ts) use these.
 */

export type BotCommand =
  | { cmd: "status" }
  | { cmd: "list" }
  | { cmd: "freeze" }
  | { cmd: "topup"; id: string }
  | { cmd: "help" }
  | { cmd: "unknown"; text: string };

/** Parse a Telegram message into a command. `/topup mum`, `/freeze`, `/status`, `/list`. */
export function parseCommand(text: string): BotCommand {
  const t = (text ?? "").trim();
  // Strip a leading slash and any @botname suffix (/topup@KeeplineBot mum).
  const m = t.match(/^\/?([a-zA-Z_]+)(?:@\w+)?(?:\s+(.*))?$/);
  if (!m) return { cmd: "unknown", text: t };
  const name = m[1].toLowerCase();
  const arg = (m[2] ?? "").trim();
  switch (name) {
    case "status":
    case "leash":
      return { cmd: "status" };
    case "list":
    case "beneficiaries":
      return { cmd: "list" };
    case "freeze":
    case "revoke":
      return { cmd: "freeze" };
    case "topup":
    case "pay": {
      const id = arg.split(/\s+/)[0]?.toLowerCase() ?? "";
      if (!/^[a-z0-9-]+$/.test(id)) return { cmd: "unknown", text: t };
      return { cmd: "topup", id };
    }
    case "start":
    case "help":
      return { cmd: "help" };
    default:
      return { cmd: "unknown", text: t };
  }
}

/** Only the owner's chat may command the bot. */
export function isAuthorizedChat(chatId: number | string, allowed: string | undefined): boolean {
  if (!allowed) return false;
  return String(chatId) === String(allowed).trim();
}

export const HELP_TEXT = [
  "🔗 *Keepline*",
  "/status - the leash, cap and runway",
  "/list - the people you keep topped up",
  "/topup <id> - top up one beneficiary now",
  "/freeze - Freeze everyone (revoke the leash)",
].join("\n");
