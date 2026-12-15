"use client";

import { useState } from "react";
import { redirect } from "next/navigation";
import { updatePasswordAction } from "@/actions/password-reset";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default function UpdatePasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const success = useSearchParams().get("password_updated") === "1";

  if (success) {
    // Show success and redirect after a delay
    const timer = setTimeout(() => redirect("/login"), 2500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await updatePasswordAction({ password, confirmPassword });

    if (result.status === "error") {
      setError(result.message);
    } else {
      redirect("/login?password_updated=1");
    }

    setSubmitting(false);
  };

  return (
    <Card className="mx-auto w-full max-w-md my-8">
      <CardHeader>
        <CardTitle>Set Password Baru</CardTitle>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            placeholder="Password baru"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            required
          />
          <Input
            type="password"
            placeholder="Konfirmasi password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={submitting}
            required
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? "Menyimpan..." : "Simpan Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}