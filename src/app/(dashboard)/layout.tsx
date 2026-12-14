import { Suspense } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import {
  DashboardHeader,
  DashboardHeaderSkeleton,
} from "@/components/layout/dashboard-header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-surface min-h-dvh">
      <Sidebar userName={undefined} />
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <Suspense fallback={<DashboardHeaderSkeleton />}>
          <DashboardHeader />
        </Suspense>
        <main className="flex-1 overflow-y-auto custom-scroll p-4 lg:p-8">
          <div className="max-w-[1200px] w-full mx-auto flex flex-col gap-gutter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
