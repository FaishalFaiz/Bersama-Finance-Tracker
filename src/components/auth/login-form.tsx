"use client";

import { useState } from "react";
import { signInAction } from "@/actions/auth";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  [submitting, setSubmitting] = useState(false);
  [error, setError] = useState<string | null>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Check for rate limited redirect
  const retryAfter = searchParams.get("retryAfter");

  useEffect(() => {
    if (retryAfter) {
      const timer = setTimeout(() => {
        setError(
          `Terlalu banyak percobaan login. Coba lagi dalam ${retryAfter} detik.`,
        );
        clearTimeout(timer);
      }, parseInt(retryAfter) * 1000);
    }
  }, [retryAfter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await signInAction({ email, password });

    if (result.status === "error") {
      setError(result.message);
    } else {
      // Successful login, redirect based on next param
      const next = searchParams.get("next") || "/dashboard";
      window.location.href = next;
    }

    setSubmitting(false);
  };

  return (
    <Card className="mx-auto w-full max-w-md my-8">
      <CardHeader>
        <CardTitle>Masuk</CardTitle>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive">{error}</Alert>}

        {retryAfter && (
          <p className="text-sm text-on-surface-variant mb-4">
            Terlalu banyak percobaan login. Coba lagi dalam <strong>{retryAfter}</strong> detik.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            Masuk
          </Button>

          <div className="mt-4 text-sm text-on-surface-variant">
            <a href="/auth/reset-password" className="underline">
              Lupa password?
            </a>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}