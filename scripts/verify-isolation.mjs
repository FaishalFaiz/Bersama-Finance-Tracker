#!/usr/bin/env node
/**
 * End-to-end RLS check for the Bersama schema.
 *
 * Requires `supabase/schema.sql` to have been executed first.
 * Creates two throwaway users, writes a transaction as user A, then verifies
 * that user B cannot read or modify it. Users are deleted afterwards.
 *
 * Usage:
 *   npm run test:isolation
 */
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./_env.mjs";

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.error("✖ Supabase env vars are missing. Fill .env.local first.");
  process.exit(1);
}

const stamp = Date.now();
const password = `Isolation-${stamp}-Aa1!`;
const emailA = `isolation-a-${stamp}@example.com`;
const emailB = `isolation-b-${stamp}@example.com`;

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function userClient() {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function fail(message) {
  console.error(`✖ ${message}`);
}

function pass(message) {
  console.log(`✔ ${message}`);
}

let userA;
let userB;
let transactionId;

try {
  const { data: a, error: errorA } = await admin.auth.admin.createUser({
    email: emailA,
    password,
    email_confirm: true,
  });
  if (errorA) throw new Error(`create user A: ${errorA.message}`);
  userA = a.user;

  const { data: b, error: errorB } = await admin.auth.admin.createUser({
    email: emailB,
    password,
    email_confirm: true,
  });
  if (errorB) throw new Error(`create user B: ${errorB.message}`);
  userB = b.user;

  const clientA = userClient();
  const { error: signInAError } = await clientA.auth.signInWithPassword({
    email: emailA,
    password,
  });
  if (signInAError) throw new Error(`sign in A: ${signInAError.message}`);

  const clientB = userClient();
  const { error: signInBError } = await clientB.auth.signInWithPassword({
    email: emailB,
    password,
  });
  if (signInBError) throw new Error(`sign in B: ${signInBError.message}`);

  const { data: inserted, error: insertError } = await clientA
    .from("transactions")
    .insert({
      user_id: userA.id,
      type: "expense",
      amount: 12345,
      merchant: "Uji Isolasi RLS",
      description: "Dibuat oleh scripts/verify-isolation.mjs",
      status: "confirmed",
    })
    .select("id")
    .single();

  if (insertError) throw new Error(`insert as A: ${insertError.message}`);
  transactionId = inserted.id;
  pass("User A can insert their own transaction.");

  const { data: ownRow, error: ownError } = await clientA
    .from("transactions")
    .select("id")
    .eq("id", transactionId);
  if (ownError) throw new Error(`select as A: ${ownError.message}`);
  if (ownRow.length !== 1) throw new Error("User A cannot read their own transaction.");

  const { data: bRows, error: bSelectError } = await clientB
    .from("transactions")
    .select("id")
    .eq("id", transactionId);
  if (bSelectError) throw new Error(`select as B: ${bSelectError.message}`);
  if (bRows.length !== 0) {
    throw new Error("RLS FAILED: user B can read user A's transaction.");
  }
  pass("User B cannot read user A's transaction.");

  const { data: bUpdate, error: bUpdateError } = await clientB
    .from("transactions")
    .update({ merchant: "Hacked" })
    .eq("id", transactionId)
    .select("id");
  if (bUpdateError) throw new Error(`update as B: ${bUpdateError.message}`);
  if (bUpdate.length !== 0) {
    throw new Error("RLS FAILED: user B can modify user A's transaction.");
  }
  pass("User B cannot modify user A's transaction.");

  const { data: bDelete, error: bDeleteError } = await clientB
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .select("id");
  if (bDeleteError) throw new Error(`delete as B: ${bDeleteError.message}`);
  if (bDelete.length !== 0) {
    throw new Error("RLS FAILED: user B can delete user A's transaction.");
  }
  pass("User B cannot delete user A's transaction.");

  const { data: aProfiles, error: profileError } = await clientA
    .from("profiles")
    .select("id");
  if (profileError) throw new Error(`profiles as A: ${profileError.message}`);
  if (!aProfiles.some((profile) => profile.id === userA.id)) {
    throw new Error("Profile row was not created by the handle_new_user trigger.");
  }
  if (aProfiles.length !== 1) {
    throw new Error("RLS FAILED: user A can read other profiles.");
  }
  pass("Profile isolation and signup trigger work.");

  console.log("\nSemua pemeriksaan isolasi data lolos.");
} catch (error) {
  fail(error.message);
  process.exitCode = 1;
} finally {
  if (transactionId) {
    await admin.from("transactions").delete().eq("id", transactionId);
  }
  if (userA) await admin.auth.admin.deleteUser(userA.id);
  if (userB) await admin.auth.admin.deleteUser(userB.id);
  console.log("↺ Data uji dibersihkan.");
}
