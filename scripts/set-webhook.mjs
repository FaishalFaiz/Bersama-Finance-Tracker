#!/usr/bin/env node
/**
 * Register the Telegram webhook.
 *
 * Usage:
 *   npm run bot:set-webhook
 *   npm run bot:set-webhook -- --url https://your-app.vercel.app
 */
import { loadEnv } from "./_env.mjs";

loadEnv();

const args = process.argv.slice(2);
const urlFlagIndex = args.indexOf("--url");
const explicitUrl = urlFlagIndex !== -1 ? args[urlFlagIndex + 1] : undefined;

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const appUrl = explicitUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

if (!token) {
  console.error("✖ TELEGRAM_BOT_TOKEN is missing. Add it to .env.local.");
  process.exit(1);
}

if (!secret) {
  console.error("✖ TELEGRAM_WEBHOOK_SECRET is missing. Add it to .env.local.");
  process.exit(1);
}

const webhookUrl = `${appUrl.replace(/\/+$/, "")}/api/telegram`;

if (!webhookUrl.startsWith("https://")) {
  console.error(
    `✖ Telegram requires an HTTPS webhook URL. Got: ${webhookUrl}\n` +
      "  Use --url https://your-public-url after deploying (or a tunnel).",
  );
  process.exit(1);
}

const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  }),
});

const result = await response.json();

if (!result.ok) {
  console.error("✖ Failed to set webhook:", result.description ?? result);
  process.exit(1);
}

console.log(`✔ Webhook registered: ${webhookUrl}`);
