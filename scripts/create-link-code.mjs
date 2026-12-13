#!/usr/bin/env node
/**
 * Create a one-time Telegram link code for an existing account.
 *
 * Usage:
 *   npm run bot:link -- --email you@example.com
 *
 * Prints the 8-character code and a t.me deep link. The code is stored as a
 * SHA-256 hash in `link_codes` and expires after 15 minutes.
 */
import { createHash, randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./_env.mjs";

loadEnv();

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
const CODE_LENGTH = 8;
const TTL_MINUTES = 15;

function generateCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += ALPHABET[randomInt(0, ALPHABET.length)];
  }
  return code;
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      const value = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : true;
      args[key] = value;
      if (value !== true) i += 1;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const botUsername = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";

if (!url || !serviceKey) {
  console.error("✖ Supabase env vars are missing. Fill .env.local first.");
  process.exit(1);
}

if (!email) {
  console.error("✖ Usage: npm run bot:link -- --email you@example.com");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: profile, error: profileError } = await admin
  .from("profiles")
  .select("id, display_name, email")
  .ilike("email", email)
  .maybeSingle();

if (profileError) {
  console.error("✖ Could not read profiles:", profileError.message);
  process.exit(1);
}

if (!profile) {
  console.error(`✖ No profile found for ${email}. Register on the web first.`);
  process.exit(1);
}

const { data: existing } = await admin
  .from("identities")
  .select("id, username, created_at")
  .eq("user_id", profile.id)
  .eq("provider", "telegram")
  .maybeSingle();

if (existing) {
  console.log(
    `ℹ Akun ini sudah terhubung ke Telegram (@${existing.username ?? "tanpa username"}).`,
  );
  console.log("  Kode baru tetap dibuat jika kamu ingin menautkan akun Telegram lain.");
}

const code = generateCode();
const codeHash = createHash("sha256").update(code).digest("hex");
const expiresAt = new Date(Date.now() + TTL_MINUTES * 60_000).toISOString();

const { error: insertError } = await admin.from("link_codes").insert({
  user_id: profile.id,
  code_hash: codeHash,
  expires_at: expiresAt,
});

if (insertError) {
  console.error("✖ Could not create link code:", insertError.message);
  process.exit(1);
}

console.log("");
console.log(`Akun     : ${profile.display_name ?? "-"} <${profile.email ?? email}>`);
console.log(`Kode     : ${code}`);
console.log(`Berlaku  : ${TTL_MINUTES} menit`);
console.log(`Deep link: https://t.me/${botUsername}?start=${code}`);
console.log("");
console.log(`Buka Telegram lalu kirim: /start ${code}`);
