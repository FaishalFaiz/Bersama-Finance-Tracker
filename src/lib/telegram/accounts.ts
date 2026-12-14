import "server-only";

import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export interface LinkedAccount {
  userId: string;
  displayName: string;
  telegramUsername: string | null;
}

export async function findLinkedAccount(
  telegramUserId: number,
): Promise<LinkedAccount | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("identities")
    .select("user_id, username")
    .eq("provider", "telegram")
    .eq("external_id", String(telegramUserId))
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, email")
    .eq("id", data.user_id)
    .maybeSingle();

  return {
    userId: data.user_id,
    displayName: profile?.display_name ?? profile?.email?.split("@")[0] ?? "Sahabat",
    telegramUsername: data.username,
  };
}

export type LinkResult =
  { status: "ok"; account: LinkedAccount } | { status: "invalid" } | { status: "taken" };

export type UnlinkResult =
  | { status: "unlinked"; displayName: string }
  | { status: "none" };

/** Detach the Telegram chat from whichever Bersama account it belongs to. */
export async function unlinkTelegramAccount(
  telegramUserId: number,
): Promise<UnlinkResult> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("identities")
    .select("id, user_id")
    .eq("provider", "telegram")
    .eq("external_id", String(telegramUserId))
    .maybeSingle();

  if (error) throw error;
  if (!data) return { status: "none" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, email")
    .eq("id", data.user_id)
    .maybeSingle();

  const { error: deleteError } = await supabase
    .from("identities")
    .delete()
    .eq("id", data.id);

  if (deleteError) throw deleteError;

  return {
    status: "unlinked",
    displayName:
      profile?.display_name ?? profile?.email?.split("@")[0] ?? "akun sebelumnya",
  };
}

/** Consume a one-time link code and attach the Telegram identity. */
export async function linkTelegramAccount(input: {
  code: string;
  telegramUserId: number;
  username?: string;
}): Promise<LinkResult> {
  const supabase = createAdminClient();
  const code = input.code.trim().toUpperCase();
  const codeHash = createHash("sha256").update(code).digest("hex");

  const { data: row, error } = await supabase
    .from("link_codes")
    .select("id, user_id, expires_at, used_at")
    .eq("code_hash", codeHash)
    .maybeSingle();

  if (error) throw error;
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    return { status: "invalid" };
  }

  const { data: existing, error: existingError } = await supabase
    .from("identities")
    .select("user_id")
    .eq("provider", "telegram")
    .eq("external_id", String(input.telegramUserId))
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing && existing.user_id !== row.user_id) {
    return { status: "taken" };
  }

  const { error: upsertError } = await supabase.from("identities").upsert(
    {
      user_id: row.user_id,
      provider: "telegram",
      external_id: String(input.telegramUserId),
      username: input.username ?? null,
    },
    { onConflict: "provider,external_id" },
  );

  if (upsertError) throw upsertError;

  await supabase
    .from("link_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("id", row.id);

  const account = await findLinkedAccount(input.telegramUserId);
  return account ? { status: "ok", account } : { status: "invalid" };
}
