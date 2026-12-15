"use server";

import { headers } from "next/headers";
import { z } from "zod";
import {
  requestPasswordReset,
  setNewPassword,
} from "@/actions/auth";
import type { AuthState } from "@/lib/auth-state";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .email("Format email belum benar")
  .transform((value) => value.toLowerCase());

const passwordSchema = z.string().min(8, "Password minimal 8 karakter");

const resetRequestSchema = z.object({ email: emailSchema });
const updatePasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: passwordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

function fieldErrorsOf(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors;
}

/** Kirim email reset password. Rate limited: 3 per 15 menit per IP. */
export async function sendPasswordResetAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = resetRequestSchema.safeParse({ email: formData.get("email") });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Masukkan email yang valid.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  return requestPasswordReset(parsed.data.email);
}

/** Update password setelah klik tautan dari email. Rate limited: 5 per 10 menit per IP. */
export async function updatePasswordAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali password.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  return setNewPassword(
    String(formData.get("password") ?? ""),
    String(formData.get("confirmPassword") ?? ""),
  );
}