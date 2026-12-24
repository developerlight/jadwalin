"use client";

import { Button } from "@/components/ui/button";
import { NAMA_HARI, type HariWaktu } from "@/lib/engine";
import { cn } from "@/lib/utils";

interface Props {
  hari: HariWaktu[];
  nilai: number;
  onUbah: (hari: number) => void;
  hariIni?: number;
  /** Teks kecil di bawah nama hari, misalnya jumlah jam yang ditutup. */
  keterangan?: (h: HariWaktu) => string;
  className?: string;
}

export function PilihHari({ hari, nilai, onUbah, hariIni, keterangan, className }: Props) {
  return (
    <div className={cn("grid grid-cols-3 gap-1 sm:flex sm:flex-wrap", className)} role="group" aria-label="Hari">
      {hari.map((x) => (
        <Button
          key={x.hari}
          type="button"
          variant="outline"
          aria-pressed={x.hari === nilai}
          onClick={() => onUbah(x.hari)}
          className={cn(
            "h-auto min-h-10 flex-col gap-0 px-2 py-1",
            x.hari === nilai && "border-primary bg-accent font-bold text-primary hover:text-primary dark:border-primary dark:bg-accent",
          )}
        >
          {NAMA_HARI[x.hari]}
          {x.hari === hariIni && <span className="text-xs font-medium text-primary">Hari ini</span>}
          {keterangan && <span className="text-xs font-normal text-muted-foreground">{keterangan(x)}</span>}
        </Button>
      ))}
    </div>
  );
}
