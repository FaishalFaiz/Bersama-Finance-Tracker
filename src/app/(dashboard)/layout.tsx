import { MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-surface flex h-dvh w-full overflow-hidden">
      <Sidebar />
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        <MobileNav />
        <main className="custom-scroll flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-gutter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
