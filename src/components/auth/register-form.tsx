"use client";

import { useEffect, useState } from "react";
import { register } from "@/actions/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default function RegisterForm() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const success = useSearchParams().get("registered") === "true";
  const router = useRouter();

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    }
  }, [success, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await register(displayName, email, password);

    if (result.status === "error") {
      setError(result.message || null);
    } else if (result.status === "success") {
      // Success - user needs to verify email
      const url = new URL("/auth/verify-email", window.location.origin);
      url.searchParams.set("registered", "true");
      window.history.replaceState({}, "", url);
    }

    setSubmitting(false);
  };

  return (
    <Card className="mx-auto w-full max-w-md my-8">
      <CardHeader>
        <CardTitle>Daftar</CardTitle>
      </CardHeader>
      <CardContent>
        {error && <Alert tone="error">{error}</Alert>}

        {success ? (
          <p className="text-center text-sm text-on-surface-variant">
            Tautan verifikasi telah dikirim ke email Anda. Cek kotak masuk dan lakukan verifikasi untuk melanjutkan.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              placeholder="Nama Lengkap"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
            <Input
              type="email"
              placeholder="email@contoh.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" disabled={submitting}>
              Daftar
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}