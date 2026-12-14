import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Bersama — Catat Keuangan Semudah Kirim Pesan",
    template: "%s · Bersama",
  },
  description:
    "Bersama adalah asisten keuangan pribadi via Telegram. Cukup kirim chat atau foto struk, AI mencatat dan mengategorikan otomatis ke dasbor web yang rapi.",
  applicationName: "Bersama",
  keywords: [
    "keuangan pribadi",
    "finance tracker",
    "telegram bot",
    "catat pengeluaran",
    "AI keuangan",
  ],
  openGraph: {
    title: "Bersama — Catat Keuangan Semudah Kirim Pesan",
    description:
      "Asisten keuangan pribadi via Telegram. Kirim chat atau foto struk, otomatis tercatat rapi di dasbor.",
    type: "website",
    locale: "id_ID",
    siteName: "Bersama",
  },
};

export const viewport: Viewport = {
  themeColor: "#f8f9ff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- App Router root layout, not pages/_document */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        <link rel="icon" href="/logo-bersama.svg" type="image/svg+xml" />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
