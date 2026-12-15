import { Suspense } from "react";
import UpdatePasswordForm from "./form";

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-md my-8 p-8">Memuat...</div>}>
      <UpdatePasswordForm />
    </Suspense>
  );
}