"use client";

import Link from "next/link";
import { useState } from "react";
import { requestPasswordReset } from "@/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await requestPasswordReset(email);

    if (result.status === "error") {
      setError(result.message ?? "Terjadi kendala. Coba lagi sebentar lagi.");
    } else {
      setSent(true);
    }

    setSubmitting(false);
  };

  if (sent) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
            Cek email Anda
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Kami sudah mengirim tautan untuk mengatur ulang password.
          </p>
        </div>

        <Alert tone="success">
          Jika <span className="font-semibold">{email}</span> terdaftar, tautan reset
          password akan segera masuk. Cek juga folder spam.
        </Alert>

        <button
          type="button"
          onClick={() => setSent(false)}
          className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3 font-semibold shadow-sm transition-colors"
        >
          Kirim ke email lain
        </button>

        <div className="border-outline-variant/40 font-body-md text-body-md text-on-surface-variant border-t pt-4 text-center">
          Sudah ingat password?{" "}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
          Lupa password?
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Masukkan email akun Anda, kami kirimkan tautan untuk membuat password baru.
        </p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          icon="mail"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <SubmitButton pending={submitting} icon="send">
          Kirim tautan reset
        </SubmitButton>
      </form>

      <div className="border-outline-variant/40 font-body-md text-body-md text-on-surface-variant border-t pt-4 text-center">
        Sudah ingat password?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Masuk
        </Link>
      </div>
    </div>
  );
}
