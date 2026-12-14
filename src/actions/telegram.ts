"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

/** Detach the signed-in user's Telegram identity from the web dashboard. */
export async function disconnectTelegramAction(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("identities")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", "telegram");

  if (error) {
    return { status: "error", message: "Gagal memutus Telegram. Coba lagi." };
  }

  revalidatePath("/pengaturan");
  revalidatePath("/dashboard");

  return { status: "success", message: "Telegram diputuskan." };
}
