import Link from "next/link";
import { CopyrightYear } from "@/components/ui/copyright-year";

const links = [
  { href: "#masalah", label: "Masalah" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#kelebihan", label: "Kelebihan" },
  { href: "#perbandingan", label: "Perbandingan" },
];

export function LandingFooter() {
  return (
    <footer className="border-outline-variant/30 bg-surface-container-low w-full border-t">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-8 py-6 md:flex-row">
        <p className="font-body-md text-body-md text-on-surface-variant">
          © <CopyrightYear /> Bersama. Semua hak dilindungi.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-all duration-200"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-all duration-200"
          >
            Masuk
          </Link>
          <Link
            href="/privasi"
            className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-all duration-200"
          >
            Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
