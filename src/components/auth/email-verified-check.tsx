"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export default function EmailVerifiedCheck({
  children,
  backUrl,
}: {
  children: React.ReactNode;
  backUrl?: string;
}) {
  const pathname = usePathname();
  const [verified, setVerified] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if email is verified on component mount
    // This uses a simple approach: check via Supabase Auth user session
    // In production, this would be a server-side check, but we do client-side
    // fallback for immediate UI feedback
    async function checkVerified() {
      try {
        // Try to get user session - this is a client-side approximation
        // The real check happens in proxy.ts server-side
        const { data: { session } } = await SupabseAuth.getSession();
        if (session?.user?.email_confirmed_at) {
          setVerified(true);
        } else {
          setVerified(false);
        }
      } catch {
        setVerified(null); // Unknown, allow access
      } finally {
        setLoading(false);
      }
    }

    checkVerified();
  }, [pathname]);

  if (loading) {
    return <p className="text-center py-8">Sedang memverifikasi...</p>;
  }

  if (!verified) {
    // Show verification required page
    return (
      <Card className="mx-auto w-full max-w-md my-8">
        <CardHeader>
          <CardTitle>Verifikasi Email Diperlukan</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-on-surface-variant mb-6">
            Untuk melanjutkan, verifikasi email terlebih dahulu. Kami telah mengirim tautan ke email terdaftar Anda.
          </p>
          <Button
            onClick={() => window.history.back()}
            className="w-full mb-3"
          >
            Kembali
          </Button>
          <Button
            onClick={() => window.location.pathname = "/auth/verify-email"}
            className="w-full"
          >
            Kirim Tautan Verifikasi Lagi
          </Button>
        </CardContent>
      </Card>
    );
  }

  // User is verified, render children
  return <div className="pt-8">{children}</div>;
}

/** Helper to get Supabase session on client */
declare global {
  interface Window {
    SupabseAuth?: {
      getSession: () => Promise<{ data: { session: { user: { email_confirmed_at?: string } } } }>;
    };
  }
}