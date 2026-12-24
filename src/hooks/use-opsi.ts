"use client";

import { useQuery } from "@tanstack/react-query";
import type { Opsi } from "@/components/app/Pilih";
import axios from "@/lib/axios";
import type { JenisMaster } from "@/lib/validations/master";

/** Seluruh baris satu jenis data master. */
export function useDaftar(jenis: JenisMaster): any[] {
  const { data } = useQuery({
    queryKey: ["opsi", jenis],
    queryFn: async () => (await axios.get(`/api/master/${jenis}`, { params: { semua: 1 } })).data.data as any[],
  });
  return data ?? [];
}

/** Pilihan untuk kotak pilih, diambil dari data master. */
export function useOpsi(jenis: JenisMaster): Opsi[] {
  return useDaftar(jenis)
    .map((r) => ({ value: String(r.id), label: r.nama, sub: r.kode }))
    .sort((a, b) => a.label.localeCompare(b.label, "id", { numeric: true }));
}
