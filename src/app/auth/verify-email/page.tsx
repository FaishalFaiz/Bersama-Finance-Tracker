"use client";

import { useState } from "react";
import { redirect } from "next/navigation";
import { sendPasswordResetAction } from "@/actions/password-reset";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const wasJustSent = searchParams.get("just_sent") === "1";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResending(true);
    setError(null);
    setSuccess(false);

    const result = await sendPasswordResetAction({ email });

    if (result.status === "error") {
      setError(result.message);
    } else if (result.status === "success") {
      setSuccess(true);
      // Set query param to show "just sent" message
      const url = new URL(pathname, window.location.origin);
      url.searchParams.set("just_sent", "1");
      window.history.replaceState({}, "", url);
    }

    setResending(false);
  };

  return (
    <Card className="mx-auto w-full max-w-md my-8">
      <CardHeader>
        <CardTitle>Verifikasi Email</CardTitle>
      </CardHeader>
      <CardContent>
        {success ? (
          <p style={{ textAlign: "center", color: "#10b981" }}>
            Tautan verifikasi telah dikirim. Cek email Anda.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              placeholder="email@contoh.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={resending}
              required
            />
            <Button type="submit" disabled={resending}>
              {resending ? "Mengirim..." : "Kirim Tautan"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}