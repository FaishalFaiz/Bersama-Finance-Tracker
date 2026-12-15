"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import type { AuthState } from "@/lib/auth-state";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .email("Format email belum benar")
  .transform((value) => value.toLowerCase());

const passwordSchema = z.string().min(8, "Password minimal 8 karakter");

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password wajib diisi"),
});

const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(60, "Nama maksimal 60 karakter"),
  email: emailSchema,
  password: passwordSchema,
});

const emailOnlySchema = z.object({ email: emailSchema });

function fieldErrorsOf(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors;
}

function safeNext(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

function friendlyError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email atau password salah. Coba periksa kembali.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masuk Anda lalu klik tautan konfirmasi.";
  }
  if (normalized.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk atau gunakan tautan ajaib.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (normalized.includes("password should be")) {
    return "Password terlalu lemah. Gunakan minimal 8 karakter.";
  }
  if (normalized.includes("signup is disabled")) {
    return "Pendaftaran sedang dinonaktifkan. Hubungi admin.";
  }
  return "Terjadi kendala. Coba lagi sebentar lagi.";
}

/** Rate limit configs per action */
const LOGIN_RL = { max: 5, windowMs: 15 * 60 * 1000 };
const REGISTER_RL = { max: 3, windowMs: 15 * 60 * 1000 };
const MAGIC_LINK_RL = { max: 3, windowMs: 15 * 60 * 1000 };
const PASSWORD_RESET_RL = { max: 3, windowMs: 15 * 60 * 1000 };
const UPDATE_PASSWORD_RL = { max: 5, windowMs: 10 * 60 * 1000 };

export async function signInAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data yang Anda masukkan.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  // Rate limit by IP
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:login:${ip}`, LOGIN_RL.max, LOGIN_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan login. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { status: "error", message: friendlyError(error.message) };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signUpAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data yang Anda masukkan.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  // Rate limit by IP
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:register:${ip}`, REGISTER_RL.max, REGISTER_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  if (formData.get("consent") !== "on") {
    return {
      status: "error",
      message: "Anda perlu menyetujui pemrosesan data untuk melanjutkan.",
      fieldErrors: { consent: ["Centang persetujuan terlebih dahulu"] },
    };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        display_name: parsed.data.displayName,
        consent_accepted: "true",
      },
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return { status: "error", message: friendlyError(error.message) };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    status: "success",
    message:
      "Akun dibuat. Kami mengirim tautan konfirmasi ke email Anda — klik tautan itu untuk mulai menggunakan Bersama.",
  };
}

export async function sendMagicLinkAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = emailOnlySchema.safeParse({ email: formData.get("email") });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Masukkan email yang valid terlebih dahulu.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  // Rate limit by IP
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:magic-link:${ip}`, MAGIC_LINK_RL.max, MAGIC_LINK_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak permintaan tautan masuk. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
      shouldCreateUser: false,
    },
  });

  if (error) {
    return { status: "error", message: friendlyError(error.message) };
  }

  return {
    status: "success",
    message: "Tautan masuk sudah dikirim. Cek email Anda (juga folder spam).",
  };
}

/** Send password reset link + rate limit */
export async function sendPasswordResetAction(
  _prevState: AuthState | undefined,
  formData: FormData,
): Promise<AuthState> {
  const parsed = z.object({ email: emailSchema }).safeParse({ email: formData.get("email") });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Masukkan email yang valid.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  // Rate limit by IP
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:password-reset:${ip}`, PASSWORD_RESET_RL.max, PASSWORD_RESET_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak permintaan reset password. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/update-password`,
  });

  if (error) {
    return { status: "error", message: "Gagal mengirim email reset. Coba lagi sebentar." };
  }

  return {
    status: "success",
    message: "Jika email terdaftar, tautan reset password akan dikirim. Cek kotak masuk (dan folder spam).",
  };
}

/** Update password after reset link click + rate limit */
export async function updatePasswordAction(
  _prevState: AuthState | undefined,
  formData: FormData,
): Promise<AuthState> {
  const parsed = z
    .object({ password: passwordSchema, confirmPassword: passwordSchema })
    .safeParse({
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

  // Rate limit by IP
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:update-password:${ip}`, UPDATE_PASSWORD_RL.max, UPDATE_PASSWORD_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) {
    return { status: "error", message: "Gagal memperbarui password. Tautan mungkin sudah kedaluwarsa." };
  }

  redirect("/login?password_updated=1");
}