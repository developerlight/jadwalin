"use client";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useSidebar } from "@/hooks/use-sidebar";
import { MenuNav } from "./MenuNav";

export function MobileNav() {
  const { isMobileOpen, setMobileOpen } = useSidebar();
  return (
    <Sheet open={isMobileOpen} onOpenChange={setMobileOpen}>
      <SheetContent side="left" className="w-72 gap-0 p-0">
        <div className="flex h-14 shrink-0 items-center border-b px-5">
          <SheetTitle className="text-lg font-bold text-primary">Jadwalin</SheetTitle>
          <SheetDescription className="sr-only">Menu utama</SheetDescription>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <MenuNav onPilih={() => setMobileOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
