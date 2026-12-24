import { useSyncExternalStore } from "react";

// Sama dengan titik henti `md` di Tailwind.
const LEBAR = "(min-width: 48rem)";

function langganan(ubah: () => void) {
  const m = window.matchMedia(LEBAR);
  m.addEventListener("change", ubah);
  return () => m.removeEventListener("change", ubah);
}

/**
 * Benar mulai lebar `md`. Jadwal baru digambar setelah datanya dimuat di browser,
 * jadi nilai yang benar sudah dipakai sejak gambar pertama.
 */
export function useLayarLebar(): boolean {
  return useSyncExternalStore(
    langganan,
    () => window.matchMedia(LEBAR).matches,
    () => true,
  );
}

const tanpaLangganan = () => () => {};

/** Hari ini menurut jam di perangkat pengguna. Senin = 1 sampai Minggu = 7. */
export function useHariIni(): number {
  return useSyncExternalStore(
    tanpaLangganan,
    () => new Date().getDay() || 7,
    () => 0,
  );
}
