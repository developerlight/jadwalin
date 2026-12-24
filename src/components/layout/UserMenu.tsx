"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useSession } from "next-auth/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { keluar } from "@/lib/keluar";
import { usePermissionContext } from "@/providers/permission-provider";

export function UserMenu() {
  const { data: session } = useSession();
  const { permissions } = usePermissionContext();
  const nama = session?.user?.name || session?.user?.username || "Akun";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium hover:bg-accent sm:px-3">
        <UserRound className="size-5 sm:hidden" aria-hidden />
        <span className="sr-only sm:not-sr-only sm:max-w-32 sm:truncate">{nama}</span>
        <ChevronDown className="hidden size-4 sm:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block">{nama}</span>
          <span className="block text-xs font-normal text-muted-foreground">Peran: {permissions?.roleName ?? "-"}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-11" onClick={() => keluar()}>
          <LogOut className="size-4" />
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
