#!/usr/bin/env node
/** Print the current Telegram webhook configuration. */
import { loadEnv } from "./_env.mjs";

loadEnv();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error("✖ TELEGRAM_BOT_TOKEN is missing. Add it to .env.local.");
  process.exit(1);
}

const response = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
const result = await response.json();

if (!result.ok) {
  console.error("✖ Failed to read webhook info:", result.description ?? result);
  process.exit(1);
}

const info = result.result;
console.log("Telegram webhook info");
console.log("  url:                  ", info.url || "(none)");
console.log("  pending_update_count: ", info.pending_update_count ?? 0);
console.log("  last_error_date:      ", info.last_error_date ?? "-");
console.log("  last_error_message:   ", info.last_error_message ?? "-");
console.log("  max_connections:      ", info.max_connections ?? "-");
