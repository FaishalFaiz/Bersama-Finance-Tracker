"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { resendVerification, signUpAction } from "@/actions/auth";
import { initialAuthState } from "@/lib/auth-state";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialAuthState);
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const errors = state.fieldErrors ?? {};

  const handleResend = async () => {
    if (!email) {
      setResendMessage("Isi email terlebih dahulu untuk mengirim ulang tautan.");
      return;
    }
    setResending(true);
    const result = await resendVerification(email);
    setResendMessage(result.message ?? null);
    setResending(false);
  };

  if (state.status === "success") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
            Cek email Anda
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Satu langkah lagi sebelum mulai mencatat.
          </p>
        </div>

        <Alert tone="success">{state.message}</Alert>
        {resendMessage && <Alert tone="info">{resendMessage}</Alert>}

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3 font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-70"
        >
          {resending ? "Mengirim…" : "Kirim ulang tautan verifikasi"}
        </button>

        <Link
          href="/login"
          className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3 font-semibold shadow-sm transition-colors"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
          Buat akun Bersama
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Gratis, tanpa kartu kredit. Dasbor langsung siap dipakai.
        </p>
      </div>

      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      <form action={formAction} className="space-y-4">
        <Field
          label="Nama panggilan"
          name="displayName"
          type="text"
          autoComplete="name"
          placeholder="Mis. Rani"
          icon="person"
          error={errors.displayName}
          required
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          icon="mail"
          error={errors.email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          error={errors.password}
          hint="Gunakan minimal 8 karakter agar akun aman."
          minLength={8}
          required
        />

        <div className="space-y-1.5">
          <label className="font-body-md text-body-md text-on-surface-variant flex items-start gap-2.5">
            <input
              type="checkbox"
              name="consent"
              className="border-outline-variant accent-primary-container mt-0.5 h-[18px] w-[18px] rounded"
              required
            />
            <span>
              Saya setuju data transaksi diproses untuk menampilkan ringkasan keuangan
              saya.
            </span>
          </label>
          {errors.consent && (
            <p className="font-caption text-caption text-error">{errors.consent[0]}</p>
          )}
        </div>

        <SubmitButton pending={pending} icon="person_add">
          Daftar Gratis
        </SubmitButton>
      </form>

      <div className="border-outline-variant/40 font-body-md text-body-md text-on-surface-variant border-t pt-4 text-center">
        Sudah punya akun?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Masuk
        </Link>
      </div>
    </div>
  );
}
