"use client";

import { useState } from "react";
import { signUpAction } from "@/actions/auth";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default function RegisterForm() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  [submitting, setSubmitting] = useState(false);
  [error, setError] = useState<string | null>(null);
  const success = useSearchParams().get("registered") === "true";

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        window.location.href = "/dashboard";
      }, 2000);
    }
  }, [success]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await signUpAction({ displayName, email, password });

    if (result.status === "error") {
      setError(result.message);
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
        {error && <Alert variant="destructive">{error}</Alert>}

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