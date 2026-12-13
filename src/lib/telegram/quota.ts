import "server-only";

import { getDailyAiLimit } from "@/lib/gemini/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { wibDateKey } from "@/lib/utils/datetime";

/**
 * Increment the user's daily AI counter and report whether the request is
 * allowed. Fails open: a metrics hiccup should not block recording a txn.
 */
export async function tryConsumeAiQuota(userId: string): Promise<boolean> {
  const supabase = createAdminClient();
  const day = wibDateKey();

  const { data, error } = await supabase
    .from("usage_counters")
    .select("id, ai_requests")
    .eq("user_id", userId)
    .eq("day", day)
    .maybeSingle();

  if (error) return true;

  if (!data) {
    const { error: insertError } = await supabase
      .from("usage_counters")
      .insert({ user_id: userId, day, ai_requests: 1 });
    if (insertError) return true;
    return true;
  }

  if (data.ai_requests >= getDailyAiLimit()) return false;

  await supabase
    .from("usage_counters")
    .update({ ai_requests: data.ai_requests + 1 })
    .eq("id", data.id);

  return true;
}
