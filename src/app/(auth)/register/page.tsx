import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun Bersama gratis dan mulai mencatat keuangan lewat Telegram.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
