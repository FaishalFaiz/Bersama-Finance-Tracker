import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke dasbor Bersama untuk melihat ringkasan keuangan Anda.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string; message?: string }>;
}

function LoginFallback() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="bg-surface-container h-8 w-52 animate-pulse rounded-lg" />
        <div className="bg-surface-container h-4 w-64 animate-pulse rounded" />
      </div>
      <div className="space-y-3">
        <div className="bg-surface-container-low h-[70px] animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-[70px] animate-pulse rounded-xl" />
        <div className="bg-surface-container h-12 animate-pulse rounded-xl" />
      </div>
    </div>
  );
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const notice =
    params.error ?? (params.message ? decodeURIComponent(params.message) : undefined);

  return <LoginForm next={params.next} notice={notice} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
