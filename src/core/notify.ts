/**
 * Owner notifications over Telegram. A no-op unless TELEGRAM_BOT_TOKEN and
 * TELEGRAM_CHAT_ID are set, so the agent runs fine without it. Used to push a
 * receipt after every top-up and after a freeze.
 */
export async function notifyOwner(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown", disable_web_page_preview: true }),
    });
  } catch {
    /* notification is best-effort - never block or fail a payment on it */
  }
}
