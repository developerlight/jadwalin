import { Header, MobileNav, Sidebar } from "@/components/layout";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#isi"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Langsung ke isi halaman
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main id="isi" tabIndex={-1} className="relative flex-1 overflow-auto bg-muted/50 p-4 outline-none md:p-6">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
