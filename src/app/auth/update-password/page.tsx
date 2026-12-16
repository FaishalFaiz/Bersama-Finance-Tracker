import type { Metadata } from "next";
import { Suspense } from "react";
import UpdatePasswordForm from "./form";

export const metadata: Metadata = {
  title: "Password Baru",
  description: "Atur password baru untuk akun Bersama Anda.",
};

function UpdatePasswordFallback() {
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

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<UpdatePasswordFallback />}>
      <UpdatePasswordForm />
    </Suspense>
  );
}
