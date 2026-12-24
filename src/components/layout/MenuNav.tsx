"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermission } from "@/hooks/use-permission";
import { getIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** Daftar menu dari izin pengguna, dipakai oleh sidebar dan laci menu di ponsel. */
export function MenuNav({ ringkas = false, onPilih }: { ringkas?: boolean; onPilih?: () => void }) {
  const { permissions, isLoading } = usePermission();
  const pathname = usePathname();
  const menu = useMemo(
    () => permissions.filter((p) => p.showOnSidebar).sort((a, b) => a.sequence - b.sequence),
    [permissions],
  );

  if (isLoading)
    return (
      <div className="space-y-2" role="status">
        <span className="sr-only">Memuat menu</span>
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );

  return (
    <nav aria-label="Menu utama" className="space-y-1">
      {menu.map((p) => {
        if (p.isSection)
          return ringkas ? (
            <div key={p.id} className="mx-2 my-3 h-px bg-border" />
          ) : (
            <p key={p.id} className="px-3 pb-1 pt-4 text-xs font-semibold text-muted-foreground">
              {p.label}
            </p>
          );
        const href = p.href ?? "/dashboard";
        const aktif = pathname === href || pathname.startsWith(`${href}/`);
        const Ikon = getIcon(p.icon);
        return (
          <Link
            key={p.id}
            href={href}
            onClick={onPilih}
            aria-current={aktif ? "page" : undefined}
            title={ringkas ? p.label : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors",
              ringkas && "justify-center px-0",
              aktif ? "bg-accent font-semibold text-primary" : "hover:bg-accent",
            )}
          >
            <Ikon className="size-4 shrink-0" aria-hidden />
            <span className={ringkas ? "sr-only" : undefined}>{p.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
