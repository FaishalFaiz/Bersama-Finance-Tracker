"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutFormAction } from "@/actions/auth";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";
import {
  ACTIVE_ICON_STYLE,
  isActivePath,
  PRIMARY_NAV,
  SECONDARY_NAV,
  TELEGRAM_BOT_URL,
} from "@/components/layout/nav-items";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex docked left-0 h-full bg-surface-container-lowest shadow-sm flex-col justify-between w-64 px-4 py-6 shrink-0 z-20">
      <div className="flex flex-col gap-6">
        {/* Brand & User Header */}
        <Brand href="/dashboard" className="px-2" size={36} />

        {/* Primary CTA: Catat di Telegram */}
        <a
          href={TELEGRAM_BOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-95 ambient-shadow"
        >
          <span className="material-symbols-outlined text-[20px]">send</span>
          <span>Catat di Telegram</span>
        </a>

        {/* Navigation Tabs */}
        <nav aria-label="Menu Utama" className="flex flex-col gap-1.5">
          {PRIMARY_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 py-2.5 pr-3 rounded-lg text-label-lg font-label-lg transition-all duration-200 active:scale-95 ${
                  active
                    ? "text-primary font-bold border-l-4 border-primary pl-3 bg-surface-container-low/60"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <Icon
                  name={item.icon}
                  className="text-[22px] material-symbols-outlined"
                  style={active ? ACTIVE_ICON_STYLE : undefined}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Tab */}
      <div className="flex flex-col gap-1 pt-4 border-t border-outline-variant/40">
        {SECONDARY_NAV.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 py-2.5 px-3 rounded-lg text-label-lg font-label-lg transition-all duration-200 active:scale-95 ${
                active
                  ? "text-primary font-bold border-l-4 border-primary pl-3 bg-surface-container-low/60"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              }`}
            >
              <Icon
                name={item.icon}
                className="text-[22px] material-symbols-outlined"
                style={active ? ACTIVE_ICON_STYLE : undefined}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <form action={signOutFormAction} className="mt-1">
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-label-lg text-label-lg text-on-surface-variant transition-all duration-200 hover:bg-error-container/40 hover:text-error active:scale-95"
          >
            <span className="material-symbols-outlined text-[22px]">logout</span>
            <span>Keluar</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
