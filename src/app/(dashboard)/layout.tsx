import { Suspense } from "react";
import {
  DashboardHeader,
  DashboardHeaderSkeleton,
} from "@/components/layout/dashboard-header";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-surface min-h-dvh">
      <Suspense fallback={<DashboardHeaderSkeleton />}>
        <DashboardHeader />
      </Suspense>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8 md:py-10">
        {children}
      </main>
    </div>
  );
}
