#!/usr/bin/env node
/** Remove the Telegram webhook and drop pending updates. */
import { loadEnv } from "./_env.mjs";

loadEnv();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error("✖ TELEGRAM_BOT_TOKEN is missing. Add it to .env.local.");
  process.exit(1);
}

const response = await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ drop_pending_updates: true }),
});

const result = await response.json();

if (!result.ok) {
  console.error("✖ Failed to delete webhook:", result.description ?? result);
  process.exit(1);
}

console.log("✔ Webhook deleted.");
