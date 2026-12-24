"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useId, useState } from "react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface Opsi {
  value: string;
  label: string;
  sub?: string;
  /** Opsi dengan grup yang sama tampil di bawah judul grupnya, sesuai urutan kemunculan. */
  grup?: string;
}

interface Umum {
  opsi: Opsi[];
  placeholder: string;
  id?: string;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
}

function Kotak({
  teks,
  terisi,
  terpilih,
  pilih,
  opsi,
  ganda,
  className,
  kosongkan,
  ...aria
}: Omit<Umum, "placeholder"> & {
  teks: string;
  terisi: boolean;
  terpilih: string[];
  pilih: (v: string) => void;
  ganda: boolean;
  kosongkan?: () => void;
}) {
  const [buka, setBuka] = useState(false);
  const daftarId = useId();
  // Map menjaga urutan kemunculan grup.
  const kelompok = new Map<string, Opsi[]>();
  for (const o of opsi) {
    const g = o.grup ?? "";
    if (!kelompok.has(g)) kelompok.set(g, []);
    kelompok.get(g)!.push(o);
  }
  return (
    <Popover open={buka} onOpenChange={setBuka} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={buka}
          aria-controls={daftarId}
          {...aria}
          className={cn(
            "flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-2 text-left text-sm aria-invalid:border-destructive pointer-coarse:min-h-11",
            className,
          )}
        >
          <span className={cn("min-w-0 break-words", !terisi && "text-muted-foreground")}>{teks}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent id={daftarId} className="w-(--radix-popover-trigger-width) min-w-56 p-0" align="start">
        <Command>
          {opsi.length > 7 && <CommandInput placeholder="Ketik untuk mencari" />}
          <CommandList>
            <CommandEmpty>Tidak ada yang cocok</CommandEmpty>
            {kosongkan && terisi && (
              <CommandGroup>
                <CommandItem
                  value="kosongkan pilihan"
                  onSelect={() => {
                    kosongkan();
                    setBuka(false);
                  }}
                  className="min-h-10 text-muted-foreground"
                >
                  Kosongkan pilihan
                </CommandItem>
              </CommandGroup>
            )}
            {[...kelompok].map(([grup, isi]) => (
              <CommandGroup key={grup} value={grup ? undefined : "tanpa-grup"} heading={grup || undefined}>
                {isi.map((o) => {
                  const dipilih = terpilih.includes(o.value);
                  return (
                    <CommandItem
                      key={o.value}
                      value={`${o.label} ${o.sub ?? ""} ${o.grup ?? ""} ${o.value}`}
                      onSelect={() => {
                        pilih(o.value);
                        if (!ganda) setBuka(false);
                      }}
                      className="min-h-10 pointer-coarse:min-h-11"
                    >
                      <Check className={cn("size-4", !dipilih && "invisible")} aria-hidden />
                      <span className={cn("min-w-0", dipilih && "font-semibold text-primary")}>
                        {o.label}
                        {dipilih && <span className="sr-only"> (terpilih)</span>}
                        {o.sub && <span className="block text-xs font-normal text-muted-foreground">{o.sub}</span>}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function Pilih({
  nilai,
  onUbah,
  bolehKosong,
  placeholder,
  ...p
}: Umum & { nilai: string | null; onUbah: (v: string | null) => void; bolehKosong?: boolean }) {
  const ada = p.opsi.find((o) => o.value === nilai);
  return (
    <Kotak
      {...p}
      teks={ada?.label ?? placeholder}
      terisi={!!ada}
      terpilih={ada ? [ada.value] : []}
      pilih={onUbah}
      ganda={false}
      kosongkan={bolehKosong ? () => onUbah(null) : undefined}
    />
  );
}

export function PilihBanyak({ nilai, onUbah, placeholder, ...p }: Umum & { nilai: string[]; onUbah: (v: string[]) => void }) {
  const ada = p.opsi.filter((o) => nilai.includes(o.value));
  return (
    <Kotak
      {...p}
      teks={ada.map((o) => o.label).join(", ") || placeholder}
      terisi={ada.length > 0}
      terpilih={ada.map((o) => o.value)}
      pilih={(v) => onUbah(nilai.includes(v) ? nilai.filter((x) => x !== v) : [...nilai, v])}
      ganda
      kosongkan={() => onUbah([])}
    />
  );
}
