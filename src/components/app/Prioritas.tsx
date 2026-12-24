import type { Prioritas } from "@/lib/engine";
import { cn } from "@/lib/utils";

export const LABEL_PRIORITAS: Record<Prioritas, string> = { TINGGI: "Tinggi", SEDANG: "Sedang", RENDAH: "Rendah" };

/** Warna mengikuti prioritas agar blok yang harus dijaga utuh langsung terlihat. */
export const GAYA_PRIORITAS: Record<Prioritas, string> = {
  TINGGI: "bg-tinggi border-tinggi-garis",
  SEDANG: "bg-sedang border-sedang-garis",
  RENDAH: "bg-rendah border-rendah-garis",
};

export function LencanaPrioritas({ nilai }: { nilai: Prioritas }) {
  return (
    <span className={cn("inline-block rounded-sm border px-2 py-0.5 text-xs font-medium", GAYA_PRIORITAS[nilai])}>
      {LABEL_PRIORITAS[nilai]}
    </span>
  );
}
