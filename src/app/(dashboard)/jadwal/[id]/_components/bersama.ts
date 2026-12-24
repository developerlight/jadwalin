import type { Opsi } from "@/components/app/Pilih";
import type { KelasInfo } from "@/lib/engine";

export type Sudut = "kelas" | "guru" | "lab";

/** Urutan kelas per tingkat. Urutan nama di dalam satu tingkat dipertahankan. */
export function urutTingkat<T extends Pick<KelasInfo, "tingkat">>(kelas: T[]): T[] {
  return [...kelas].sort((a, b) => a.tingkat.localeCompare(b.tingkat, "id", { numeric: true }));
}

export const grupTingkat = (tingkat: string): Opsi["grup"] => `Tingkat ${tingkat}`;
