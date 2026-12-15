"use client";

import { useState } from "react";
import { submitLogin } from "@/actions/auth";
import { sendPasswordResetAction } from "@/actions/password-reset";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const pathname = usePathname();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    const result = await sendPasswordResetAction({ email });

    if (result.status === "error") {
      setError(result.message);
    } else if (result.status === "success") {
      setSuccess(true);
      // Reset form after 3 seconds
      const timer = setTimeout(() => {
        setEmail("");
        setSuccess(false);
        clearTimeout(timer);
      }, 3000);
    }

    setSubmitting(false);
  };

  return (
    <Card className="mx-auto w-full max-w-md my-8">
      <CardHeader>
        <CardTitle>Reset Password</CardTitle>
      </CardHeader>
      <CardContent>
        {success ? (
          <p style={{ textAlign: "center", color: "#10b981" }}>
            Tautan reset password telah dikirim. Cek email Anda (dan folder spam).
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              placeholder="email@contoh.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
            <Button type="submit" disabled={submitting}>
              {submitting ? "Mengirim..." : "Kirim Link Reset"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}