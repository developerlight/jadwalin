"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/hooks/use-sidebar";
import { cn } from "@/lib/utils";
import { MenuNav } from "./MenuNav";

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar();
  return (
    <aside className={cn("hidden h-dvh shrink-0 flex-col border-r bg-background md:flex", isCollapsed ? "w-16" : "w-60")}>
      <div className="flex h-14 shrink-0 items-center justify-between border-b px-3">
        {!isCollapsed && <span className="pl-2 text-lg font-bold text-primary">Jadwalin</span>}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? "Lebarkan menu" : "Ciutkan menu"}
          aria-expanded={!isCollapsed}
        >
          {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <MenuNav ringkas={isCollapsed} />
      </div>
    </aside>
  );
}
