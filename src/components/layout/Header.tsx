"use client";

import { Menu, Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";
import { useSidebar } from "@/hooks/use-sidebar";
import { UserMenu } from "./UserMenu";

export function Header() {
  const { toggleMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const { permissions } = usePermission();
  const pathname = usePathname();
  // Nama halaman diambil dari menu yang sama dengan sidebar, termasuk untuk halaman turunannya.
  const judul =
    permissions.find((p) => p.showOnSidebar && p.href && (pathname === p.href || pathname.startsWith(`${p.href}/`)))?.label ?? "Jadwalin";
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 md:px-6">
      <Button variant="ghost" size="icon" className="size-11 md:hidden" onClick={toggleMobile} aria-label="Buka menu">
        <Menu className="size-5" />
      </Button>
      <span className="min-w-0 truncate font-bold text-primary md:hidden">{judul}</span>
      <Button
        variant="ghost"
        size="icon"
        className="relative ml-auto size-11"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        aria-label="Ganti tema terang atau gelap"
      >
        <Sun className="size-5 dark:hidden" />
        <Moon className="hidden size-5 dark:block" />
      </Button>
      <UserMenu />
    </header>
  );
}
