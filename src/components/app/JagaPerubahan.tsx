"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Konfirmasi } from "./Konfirmasi";

/** Meminta konfirmasi sebelum meninggalkan halaman yang perubahannya belum disimpan. */
export function JagaPerubahan({ aktif }: { aktif: boolean }) {
  const router = useRouter();
  const [tujuan, setTujuan] = useState<string | null>(null);

  useEffect(() => {
    if (!aktif) return;
    const tutupTab = (e: BeforeUnloadEvent) => e.preventDefault();
    // Pindah lewat menu tidak memicu beforeunload, jadi klik tautan dicegat lebih dulu.
    // Link milik Next tidak berpindah bila klik sudah dibatalkan.
    const klikTautan = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.origin !== location.origin || a.pathname === location.pathname) return;
      e.preventDefault();
      setTujuan(a.pathname + a.search + a.hash);
    };
    window.addEventListener("beforeunload", tutupTab);
    document.addEventListener("click", klikTautan, true);
    return () => {
      window.removeEventListener("beforeunload", tutupTab);
      document.removeEventListener("click", klikTautan, true);
    };
  }, [aktif]);

  return (
    <Konfirmasi
      minta={
        tujuan
          ? {
              judul: "Tinggalkan halaman ini?",
              isi: "Perubahan di halaman ini belum disimpan dan akan hilang.",
              tombol: "Buang perubahan",
              merusak: true,
              jalankan: async () => router.push(tujuan),
            }
          : null
      }
      tutup={() => setTujuan(null)}
    />
  );
}
