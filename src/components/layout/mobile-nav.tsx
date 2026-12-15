"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
import { cn } from "@/lib/utils/cn";

/**
 * Mobile-only navigation: a compact header with a hamburger that opens a
 * slide-in drawer. Desktop keeps the fixed <Sidebar />.
 */
export function MobileNav() {
  const pathname = usePathname();
  // Remember which route the drawer was opened on: a route change closes it
  // automatically without a setState-in-effect.
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const open = openedFor === pathname;

  const setOpen = (next: boolean) => {
    setOpenedFor(next ? pathname : null);
  };

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenedFor(null);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <header className="bg-surface-container-lowest shadow-sm z-30 flex shrink-0 items-center justify-between px-4 py-3 lg:hidden">
        <Brand href="/dashboard" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={open}
          aria-controls="mobile-nav-drawer"
          className="text-on-surface-variant hover:bg-surface-container-low flex h-10 w-10 items-center justify-center rounded-full transition-colors"
        >
          <Icon name="menu" className="text-[24px]" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setOpen(false)}
            className="bg-inverse-surface/40 absolute inset-0 backdrop-blur-[2px]"
          />

          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className="bg-surface-container-lowest ambient-shadow absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col justify-between overflow-y-auto p-4"
          >
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <Brand href="/dashboard" />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="text-on-surface-variant hover:bg-surface-container-low flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                >
                  <Icon name="close" className="text-[22px]" />
                </button>
              </div>

              <a
                href={TELEGRAM_BOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary ambient-shadow flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 active:scale-95"
              >
                <Icon name="send" filled className="text-[20px]" />
                <span>Catat di Telegram</span>
              </a>

              <nav aria-label="Menu Utama" className="flex flex-col gap-1.5">
                {PRIMARY_NAV.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "font-label-lg text-label-lg flex items-center gap-3 rounded-lg py-2.5 pr-3 transition-colors active:scale-95",
                        active
                          ? "text-primary border-primary bg-surface-container-low/60 border-l-4 pl-3 font-bold"
                          : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                      )}
                    >
                      <Icon
                        name={item.icon}
                        className="text-[22px]"
                        style={active ? ACTIVE_ICON_STYLE : undefined}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-outline-variant/40 mt-6 flex flex-col gap-1 border-t pt-4">
              {SECONDARY_NAV.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "font-label-lg text-label-lg flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors active:scale-95",
                      active
                        ? "text-primary border-primary bg-surface-container-low/60 border-l-4 pl-3 font-bold"
                        : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                    )}
                  >
                    <Icon
                      name={item.icon}
                      className="text-[22px]"
                      style={active ? ACTIVE_ICON_STYLE : undefined}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <form action={signOutFormAction} className="mt-1">
                <button
                  type="submit"
                  className="font-label-lg text-label-lg text-on-surface-variant hover:bg-error-container/40 hover:text-error flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors active:scale-95"
                >
                  <Icon name="logout" className="text-[22px]" />
                  <span>Keluar</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
