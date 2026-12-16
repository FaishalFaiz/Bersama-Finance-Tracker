"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { resendVerification } from "@/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export default function VerifyEmailPanel() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(searchParams.get("just_sent") === "1");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setResending(true);
    setError(null);

    const result = await resendVerification(email);

    if (result.status === "error") {
      setError(result.message ?? "Gagal mengirim tautan. Coba lagi sebentar.");
    } else {
      setSent(true);
    }

    setResending(false);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
          Verifikasi email Anda
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Kami perlu memastikan email ini benar sebelum Anda mulai mencatat keuangan.
        </p>
      </div>

      {sent && (
        <Alert tone="success">
          Tautan verifikasi sudah dikirim. Buka kotak masuk (dan folder spam) lalu klik
          tautannya.
        </Alert>
      )}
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
          hint="Masukkan email yang Anda pakai saat mendaftar."
          required
        />
        <SubmitButton pending={resending} icon="forward_to_inbox">
          {sent ? "Kirim ulang tautan" : "Kirim tautan verifikasi"}
        </SubmitButton>
      </form>

      <div className="border-outline-variant/40 font-body-md text-body-md text-on-surface-variant border-t pt-4 text-center">
        Sudah terverifikasi?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Masuk
        </Link>
      </div>
    </div>
  );
}
