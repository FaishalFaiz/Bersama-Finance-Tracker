"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const deleteSchema = z.object({
  confirm: z.string().trim().min(1, "Ketik HAPUS untuk konfirmasi"),
});

/**
 * Permanently delete the signed-in account and every row that belongs to it
 * (profiles, categories, wallets, transactions, budgets, identities cascade
 * from auth.users). Deliberately requires typing HAPUS.
 */
export async function deleteAccountAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const parsed = deleteSchema.safeParse({ confirm: formData.get("confirm") });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Ketik HAPUS untuk konfirmasi.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  if (parsed.data.confirm.toUpperCase() !== "HAPUS") {
    return {
      status: "error",
      message: "Konfirmasi belum cocok. Ketik HAPUS (tanpa spasi).",
      fieldErrors: { confirm: ["Ketik HAPUS untuk konfirmasi"] },
    };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return {
      status: "error",
      message: "Gagal menghapus akun. Coba lagi sebentar lagi.",
    };
  }

  const supabase = await createClient();
  await supabase.auth.signOut();

  redirect("/?deleted=1");
}
