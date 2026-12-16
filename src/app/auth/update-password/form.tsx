"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setNewPassword } from "@/actions/auth";
import { Alert } from "@/components/ui/alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";

export default function UpdatePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const router = useRouter();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await setNewPassword(password, confirmPassword);

    if (result.status === "error") {
      setError(result.message ?? "Gagal memperbarui password. Coba lagi.");
      setSubmitting(false);
      return;
    }

    setDone(true);
    setSubmitting(false);
    setTimeout(() => router.push("/login"), 2000);
  };

  if (done) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
            Password diperbarui
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Anda akan diarahkan ke halaman masuk.
          </p>
        </div>

        <Alert tone="success">
          Password baru sudah aktif. Silakan masuk dengan password tersebut.
        </Alert>

        <Link
          href="/login"
          className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3 font-semibold shadow-sm transition-colors"
        >
          Masuk sekarang
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
          Buat password baru
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Gunakan minimal 8 karakter agar akun Anda tetap aman.
        </p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField
          label="Password baru"
          name="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          hint="Gunakan minimal 8 karakter agar akun aman."
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <PasswordField
          label="Konfirmasi password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ulangi password baru"
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
        <SubmitButton pending={submitting} icon="lock_reset">
          Simpan password
        </SubmitButton>
      </form>

      <div className="border-outline-variant/40 font-body-md text-body-md text-on-surface-variant border-t pt-4 text-center">
        Batal?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Kembali ke halaman masuk
        </Link>
      </div>
    </div>
  );
}
