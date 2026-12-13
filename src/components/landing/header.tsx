import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";

const links = [
  { href: "#masalah", label: "Masalah" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#kelebihan", label: "Kelebihan" },
  { href: "#perbandingan", label: "Perbandingan" },
];

export function LandingHeader() {
  return (
    <header className="border-outline-variant/30 bg-surface-container-lowest/90 sticky top-0 z-50 w-full border-b backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4 md:px-8">
        <Brand />

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-label-lg text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-200"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary hidden rounded-xl px-4 py-2.5 font-medium transition-colors duration-200 sm:inline-flex"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 font-semibold shadow-sm transition-all duration-200 active:scale-95"
          >
            <Icon name="send" className="text-[18px]" />
            <span>Mulai Gratis</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
