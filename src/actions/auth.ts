"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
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

/** Only allow same-origin relative redirects. */
function safeNext(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

async function appOrigin() {
  // Prefer the configured public URL so confirmation links never point at a
  // protected preview deployment (Vercel Authentication) or a local host.
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (configured) return configured;

  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) return origin;

  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  if (host) return `${proto}://${host}`;

  return "http://localhost:3000";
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

  if (formData.get("consent") !== "on") {
    return {
      status: "error",
      message: "Anda perlu menyetujui pemrosesan data untuk melanjutkan.",
      fieldErrors: { consent: ["Centang persetujuan terlebih dahulu"] },
    };
  }

  const supabase = await createClient();
  const origin = await appOrigin();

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

  const supabase = await createClient();
  const origin = await appOrigin();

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

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
