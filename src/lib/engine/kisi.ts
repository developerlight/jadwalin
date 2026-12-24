import type { Blok, HariWaktu } from "./types";
import { hitungSlot, jumlahJp } from "./waktu";

export type SelJp =
  | { jenis: "BLOK"; blok: Blok; mulai: number; durasi: number; rentang: number }
  | { jenis: "LANJUT" }
  | { jenis: "KOSONG" }
  | { jenis: "TUTUP" };

export type BarisKisi =
  | { tipe: "JP"; jp: number; sel: SelJp[] }
  | { tipe: "JEDA"; setelah: number; sel: ({ nama: string; jam: string } | null)[] };

/**
 * Menyusun tabel mingguan: kolom hari, baris JP, dengan baris jeda di antaranya.
 * Blok yang melewati istirahat tampil sebagai dua bagian agar istirahatnya tetap terlihat.
 * `rentang` adalah jumlah baris tabel yang ditempati, termasuk baris jeda milik hari lain.
 */
export function susunKisi(hari: HariWaktu[], bloks: Blok[]): BarisKisi[] {
  const maks = Math.max(0, ...hari.map(jumlahJp));
  const jeda = hari.map((h) => {
    const peta = new Map<number, { nama: string; jam: string }>();
    let jp = 0;
    for (const s of hitungSlot(h)) {
      if (s.tipe === "JP") {
        jp++;
        continue;
      }
      const nama = s.nama || (s.tipe === "ISTIRAHAT" ? "Istirahat" : "Kegiatan");
      const ada = peta.get(jp);
      peta.set(jp, ada ? { nama: `${ada.nama}, ${nama}`, jam: `${ada.jam.split("-")[0]}-${s.selesai}` } : { nama, jam: `${s.mulai}-${s.selesai}` });
    }
    return peta;
  });
  const barisJeda = (k: number) => jeda.some((j) => j.has(k));

  const baris: BarisKisi[] = [];
  for (let k = 0; k <= maks; k++) {
    if (k > 0) {
      baris.push({
        tipe: "JP",
        jp: k,
        sel: hari.map((h, d): SelJp => {
          if (k > jumlahJp(h)) return { jenis: "TUTUP" };
          const b = bloks.find((x) => x.hari === h.hari && x.mulai! <= k && k < x.mulai! + x.durasi);
          if (!b) return { jenis: "KOSONG" };
          if (k > b.mulai! && !jeda[d].has(k - 1)) return { jenis: "LANJUT" };
          const akhir = b.mulai! + b.durasi - 1;
          let rentang = 1;
          let j = k;
          while (j < akhir && !jeda[d].has(j)) {
            if (barisJeda(j)) rentang++;
            rentang++;
            j++;
          }
          return { jenis: "BLOK", blok: b, mulai: k, durasi: j - k + 1, rentang };
        }),
      });
    }
    if (barisJeda(k)) baris.push({ tipe: "JEDA", setelah: k, sel: jeda.map((j) => j.get(k) ?? null) });
  }
  return baris;
}

/** Benar bila sel jeda kosong di hari ini tertutup blok yang membentang, jadi tidak digambar. */
export function jedaTertutup(hari: HariWaktu, bloks: Blok[], setelah: number): boolean {
  return bloks.some((b) => b.hari === hari.hari && b.mulai! <= setelah && setelah < b.mulai! + b.durasi - 1);
}
