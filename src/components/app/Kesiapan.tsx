"use client";

import { AlertTriangle, CircleAlert, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import axios from "@/lib/axios";
import type { Temuan } from "@/lib/engine";
import { cn } from "@/lib/utils";

export interface DataKesiapan {
  temuan: Temuan[];
  jumlah: Record<"hari" | "jurusan" | "guru" | "kelas" | "mapel" | "lab" | "penugasan" | "jp", number>;
}

export function useKesiapan(aktif = true) {
  return useQuery({
    queryKey: ["kesiapan"],
    queryFn: async () => (await axios.get("/api/kesiapan")).data as DataKesiapan,
    enabled: aktif,
    staleTime: 0,
  });
}

export function DaftarTemuan({ temuan }: { temuan: Temuan[] }) {
  if (temuan.length === 0)
    return (
      <p className="flex items-center gap-2 text-sm font-medium">
        <CircleCheck className="size-5 text-primary" aria-hidden /> Semua data siap. Tidak ada masalah yang ditemukan.
      </p>
    );
  return (
    <ul className="max-h-96 space-y-2 overflow-y-auto">
      {temuan.map((t, i) => {
        const Ikon = t.tingkat === "ERROR" ? CircleAlert : AlertTriangle;
        return (
          <li
            key={i}
            className={cn(
              "flex items-start gap-3 rounded-md border p-3 text-sm",
              t.tingkat === "ERROR" ? "border-destructive" : "border-kapur-garis bg-kapur text-kapur-teks",
            )}
          >
            <Ikon className={cn("mt-0.5 size-4 shrink-0", t.tingkat === "ERROR" && "text-destructive")} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                <span className="sr-only">{t.tingkat === "ERROR" ? "Masalah: " : "Peringatan: "}</span>
                {t.judul}
              </p>
              <p>{t.detail}</p>
            </div>
            {t.tautan && (
              <Link href={t.tautan} className="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4">
                Perbaiki<span className="sr-only"> {t.judul}</span>
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
