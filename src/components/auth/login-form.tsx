"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "@/actions/auth";
import { initialAuthState } from "@/lib/auth-state";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";

interface LoginFormProps {
  next?: string;
  notice?: string;
}

export default function LoginForm({ next, notice }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(signInAction, initialAuthState);
  const errors = state.fieldErrors ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
          Selamat datang kembali
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Masuk untuk melihat ringkasan keuangan Anda.
        </p>
      </div>

      {notice && <Alert tone="info">{notice}</Alert>}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      {state.status === "success" && state.message && (
        <Alert tone="success">{state.message}</Alert>
      )}

      <form action={formAction} className="space-y-4">
        {next && <input type="hidden" name="next" value={next} />}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          icon="mail"
          error={errors.email}
          required
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Masukkan password"
          error={errors.password}
          required
        />

        <div className="flex justify-end">
          <Link
            href="/auth/reset-password"
            className="font-label-lg text-label-lg text-primary rounded-lg font-semibold hover:underline"
          >
            Lupa password?
          </Link>
        </div>

        <SubmitButton pending={pending} icon="login">
          Masuk
        </SubmitButton>
      </form>

      <div className="border-outline-variant/40 font-body-md text-body-md text-on-surface-variant border-t pt-4 text-center">
        Belum punya akun?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="text-primary font-semibold hover:underline"
        >
          Daftar gratis
        </Link>
      </div>
    </div>
  );
}
