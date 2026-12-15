import Link from "next/link";
import { signOutFormAction } from "@/actions/auth";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";
import { getCurrentUser } from "@/lib/auth";

export function DashboardHeaderSkeleton() {
  return (
    <header className="border-outline-variant/30 bg-surface-container-lowest/90 sticky top-0 z-40 w-full border-b backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-3.5 md:px-8">
        <Brand />
        <div className="bg-surface-container h-8 w-24 animate-pulse rounded-full" />
      </div>
    </header>
  );
}

export async function DashboardHeader() {
  const user = await getCurrentUser();
  const metadataName = user?.user_metadata?.display_name;
  const displayName =
    typeof metadataName === "string" && metadataName ? metadataName : null;
  const email = user?.email ?? null;
  const initial = (displayName ?? email ?? "B").trim().charAt(0).toUpperCase();

  return (
    <header className="border-outline-variant/30 bg-surface-container-lowest/90 sticky top-0 z-40 w-full border-b backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
        <div className="flex items-center gap-5">
          <Brand href="/dashboard" />
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/dashboard"
              className="bg-secondary-container/40 font-label-lg text-label-lg text-on-secondary-container inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold"
            >
              <Icon name="space_dashboard" className="text-[18px]" />
              Dasbor
            </Link>
            <Link
              href="/riwayat"
              className="font-label-lg text-label-lg text-on-surface-variant/60 inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-2"
            >
              <Icon name="history" className="text-[18px]" />
              Riwayat
            </Link>
            <Link
              href="/dompet"
              className="font-label-lg text-label-lg text-on-surface-variant/60 inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-2"
            >
              <Icon name="account_balance_wallet" className="text-[18px]" />
              Dompet
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="border-outline-variant/40 bg-surface-container-low hidden items-center gap-2 rounded-full border py-1 pr-3 pl-1 sm:flex">
            <span className="bg-primary-container font-label-md text-label-md text-on-primary flex h-7 w-7 items-center justify-center rounded-full font-semibold">
              {initial}
            </span>
            <span className="font-label-md text-label-md text-on-surface-variant max-w-[180px] truncate">
              {displayName ?? email ?? "Pengguna"}
            </span>
          </div>
          <form action={signOutFormAction}>
            <button
              type="submit"
              className="border-outline-variant/50 bg-surface-container-lowest font-label-md text-label-md text-on-surface-variant hover:border-error/40 hover:text-error inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 transition-colors"
            >
              <Icon name="logout" className="text-[18px]" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
