import type { CSSProperties } from "react";

export interface NavItem {
  href: string;
  label: string;
  /** Shorter label for tight mobile drawer rows, when needed. */
  shortLabel?: string;
  icon: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dasbor", icon: "dashboard" },
  { href: "/riwayat", label: "Riwayat", icon: "receipt_long" },
  { href: "/dompet", label: "Dompet & Kategori", shortLabel: "Dompet", icon: "account_balance_wallet" },
  { href: "/laporan", label: "Laporan", icon: "pie_chart" },
  { href: "/anggaran", label: "Anggaran", icon: "tune" },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/pengaturan", label: "Pengaturan", icon: "settings" },
  { href: "/bantuan", label: "Bantuan", icon: "help" },
];

/** Telegram bot deep link used by the "Catat di Telegram" CTA. */
export const TELEGRAM_BOT_URL = "https://t.me/BersamaFinanceBot";

/** Material Symbols variation used for active nav icons (filled). */
export const ACTIVE_ICON_STYLE: CSSProperties = {
  fontVariationSettings: '"FILL" 1, "wght" 400, "GRAD" 0, "opsz" 24',
};

/** True when the current path matches a nav item (including nested routes). */
export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
