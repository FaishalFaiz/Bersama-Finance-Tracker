"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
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
  if (normalized.includes("error sending") || normalized.includes("sending email")) {
    return "Email gagal dikirim karena pengaturan email server belum siap. Hubungi admin atau coba lagi nanti.";
  }
  if (normalized.includes("database error saving new user")) {
    return "Akun gagal dibuat karena kendala database. Hubungi admin.";
  }
  if (normalized.includes("password should be")) {
    return "Password terlalu lemah. Gunakan minimal 8 karakter.";
  }
  if (normalized.includes("signup is disabled")) {
    return "Pendaftaran sedang dinonaktifkan. Hubungi admin.";
  }
  return "Terjadi kendala. Coba lagi sebentar lagi.";
}

/** Canonical origin for auth emails. Production URL wins; otherwise use the request host. */
async function resolveAppOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (configured && !configured.includes("localhost")) {
    return configured;
  }

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (host) {
    const proto =
      headerStore.get("x-forwarded-proto") ??
      (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${host}`;
  }

  return configured ?? "http://localhost:3000";
}

/** Rate limit configs per action */
const LOGIN_RL = { max: 5, windowMs: 15 * 60 * 1000 };
const REGISTER_RL = { max: 3, windowMs: 15 * 60 * 1000 };
const MAGIC_LINK_RL = { max: 3, windowMs: 15 * 60 * 1000 };
const PASSWORD_RESET_RL = { max: 3, windowMs: 15 * 60 * 1000 };
const UPDATE_PASSWORD_RL = { max: 5, windowMs: 10 * 60 * 1000 };

/** Internal: perform login */
async function performLogin(email: string, password: string): Promise<AuthState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { status: "error", message: friendlyError(error.message) };
  }
  return { status: "success", message: "" };
}

/** Internal: perform register */
async function performRegister(
  displayName: string,
  email: string,
  password: string,
): Promise<AuthState> {
  const supabase = await createClient();
  const origin = await resolveAppOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, consent_accepted: "true" },
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return { status: "error", message: friendlyError(error.message) };
  }

  if (data.session) {
    redirect("/dashboard");
  }
  return { status: "success", message: "Akun dibuat. Cek email untuk verifikasi." };
}

/** Internal: send magic link */
async function performMagicLink(email: string): Promise<AuthState> {
  const supabase = await createClient();
  const origin = await resolveAppOrigin();

  const { error } = await supabase.auth.signInWithOtp({
    email,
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

/** Internal: send password reset */
async function performPasswordReset(email: string): Promise<AuthState> {
  const supabase = await createClient();
  const origin = await resolveAppOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/auth/update-password`,
  });

  if (error) {
    return { status: "error", message: "Gagal mengirim email reset. Coba lagi sebentar." };
  }

  return {
    status: "success",
    message: "Jika email terdaftar, tautan reset password akan dikirim. Cek kotak masuk (dan folder spam).",
  };
}

/** Internal: update password */
async function performUpdatePassword(password: string): Promise<AuthState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { status: "error", message: "Gagal memperbarui password. Tautan mungkin sudah kedaluwarsa." };
  }

  return { status: "success", message: "Password berhasil diperbarui." };
}

/** Server action wrapper: sign in via form */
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

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:login:${ip}`, LOGIN_RL.max, LOGIN_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan login. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  const result = await performLogin(parsed.data.email, parsed.data.password);
  if (result.status === "success") {
    redirect(safeNext(formData.get("next")));
  }
  return result;
}

/** Server action wrapper: register via form */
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

  return performRegister(parsed.data.displayName, parsed.data.email, parsed.data.password);
}

/** Server action wrapper: magic link via form */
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

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:magic-link:${ip}`, MAGIC_LINK_RL.max, MAGIC_LINK_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak permintaan tautan masuk. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }

  return performMagicLink(parsed.data.email);
}

/** Direct call: login (for client components) */
export async function login(email: string, password: string): Promise<AuthState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:login:${ip}`, LOGIN_RL.max, LOGIN_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan login. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }
  return performLogin(email, password);
}

/** Direct call: register (for client components) */
export async function register(
  displayName: string,
  email: string,
  password: string,
): Promise<AuthState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:register:${ip}`, REGISTER_RL.max, REGISTER_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }
  return performRegister(displayName, email, password);
}

/** Direct call: resend verification / magic link (for client components) */
export async function resendVerification(email: string): Promise<AuthState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:magic-link:${ip}`, MAGIC_LINK_RL.max, MAGIC_LINK_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak permintaan tautan masuk. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }
  return performMagicLink(email);
}

/** Direct call: request password reset (for client components) */
export async function requestPasswordReset(email: string): Promise<AuthState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:password-reset:${ip}`, PASSWORD_RESET_RL.max, PASSWORD_RESET_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak permintaan reset password. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }
  return performPasswordReset(email);
}

/** Direct call: update password (for client components) */
export async function setNewPassword(
  password: string,
  confirmPassword: string,
): Promise<AuthState> {
  if (password !== confirmPassword) {
    return {
      status: "error",
      message: "Konfirmasi password tidak cocok.",
      fieldErrors: { confirmPassword: ["Konfirmasi password tidak cocok"] },
    };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await rateLimit(`auth:update-password:${ip}`, UPDATE_PASSWORD_RL.max, UPDATE_PASSWORD_RL.windowMs);
  if (!rl.allowed) {
    return {
      status: "error",
      message: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((rl.retryAfterMs - Date.now()) / 60000)} menit.`,
    };
  }
  return performUpdatePassword(password);
}

/** Server action wrapper: update password via form */
export async function updatePasswordAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  return setNewPassword(
    String(formData.get("password") ?? ""),
    String(formData.get("confirmPassword") ?? ""),
  );
}

/** Sign out */
export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
  return { status: "success", message: "" };
}

/** Sign out form action (returns void for <form action> compatibility) */
export async function signOutFormAction(formData: FormData) {
  await signOutAction();
}