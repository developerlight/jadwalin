"use client";

import { useState } from "react";
import { Memuat } from "@/components/app/Halaman";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { labelPosisi, type Blok, type HasilSkenario, type Masalah, type Perubahan, type Ringkasan, type Skenario } from "@/lib/engine";
import { cn } from "@/lib/utils";

const JUDUL: Record<Skenario["kode"], [string, string]> = {
  MINIMAL: ["Perubahan paling sedikit", "Jadwal lain sebisa mungkin tetap di tempatnya."],
  RAPI: ["Lebih rapi", "Mengubah lebih banyak jadwal agar susunan keseluruhan lebih baik daripada rekomendasi 1."],
  ALTERNATIF: ["Susunan lain", "Memindahkan jadwal yang berbeda dari rekomendasi pertama."],
  IDEAL: ["Mendekati ideal", "Menata ulang lebih luas untuk hasil terbaik yang ditemukan."],
};

export function DialogSkenario({
  judul,
  hasil,
  masalah,
  sekarang,
  proses,
  terapkan,
  tutup,
}: {
  judul: string;
  hasil: HasilSkenario | null;
  masalah: Masalah;
  sekarang: Ringkasan;
  proses: boolean;
  terapkan: (s: Skenario) => void;
  tutup: () => void;
}) {
  const [pilih, setPilih] = useState(0);
  const skenario = hasil?.skenario ?? [];
  return (
    <Dialog open onOpenChange={(o) => !o && !(proses && hasil) && tutup()}>
      <DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pindahkan {judul}</DialogTitle>
          <DialogDescription>
            {!hasil
              ? "Jadwal lain perlu digeser agar tidak bentrok."
              : skenario.length > 0
                ? "Semua pilihan di bawah bebas bentrok. Pilih yang paling cocok."
                : "Belum bisa dipindahkan ke sana."}
          </DialogDescription>
        </DialogHeader>
        {!hasil ? (
          <Memuat teks="Mencari rekomendasi, sekitar 3 detik..." />
        ) : skenario.length === 0 ? (
          <p className="rounded-md border border-kapur-garis bg-kapur p-4 text-sm text-kapur-teks">{hasil.alasan ?? "Tidak ada rekomendasi yang bebas bentrok."}</p>
        ) : (
          <div role="radiogroup" aria-label="Rekomendasi" className="-mx-1 space-y-3 overflow-y-auto px-1 py-1">
            {skenario.map((s, i) => (
              <div key={s.kode} className={cn("rounded-lg border", pilih === i && "border-primary ring-1 ring-primary")}>
                <label className="flex cursor-pointer items-start gap-3 p-4">
                  <input type="radio" name="skenario" className="mt-1 size-4 accent-primary" checked={pilih === i} onChange={() => setPilih(i)} />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block text-base font-semibold">
                      Rekomendasi {i + 1}: {JUDUL[s.kode][0]}
                    </span>
                    <span className="block text-muted-foreground">{JUDUL[s.kode][1]}</span>
                    <span className="mt-2 block font-medium">{s.perubahan.length} jadwal berubah</span>
                    <Dampak a={sekarang} b={s.ringkasan} />
                  </span>
                </label>
                {pilih === i && <DaftarPerubahan isi={s.perubahan} masalah={masalah} />}
              </div>
            ))}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={tutup} disabled={proses && !!hasil}>
            {skenario.length > 0 ? "Tidak jadi" : "Tutup"}
          </Button>
          {skenario.length > 0 && (
            <Button disabled={proses} onClick={() => terapkan(skenario[pilih])}>
              {proses ? "Menerapkan..." : `Terapkan rekomendasi ${pilih + 1}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Dampak({ a, b }: { a: Ringkasan; b: Ringkasan }) {
  const isi = [
    ["Jam kosong kelas", a.jamKosongKelas, b.jamKosongKelas],
    ["Jeda guru", a.jedaGuru, b.jedaGuru],
    ["Mapel ganda sehari", a.mapelGandaSehari, b.mapelGandaSehari],
    ["Blok prioritas utuh", a.prioritasUtuh, b.prioritasUtuh],
  ].filter(([, x, y]) => x !== y);
  return (
    <span className="mt-0.5 block tabular-nums">
      {isi.length === 0 ? "Mutu susunan tetap sama" : isi.map(([n, x, y]) => `${n} dari ${x} menjadi ${y}`).join(". ")}
    </span>
  );
}

function DaftarPerubahan({ isi, masalah }: { isi: Perubahan[]; masalah: Masalah }) {
  const [semua, setSemua] = useState(false);
  const tampil = semua ? isi : isi.slice(0, 6);
  return (
    <div className="border-t px-4 py-3 text-sm">
      <ul className="space-y-2">
        {tampil.map((p, i) => {
          const gantiLab = p.dari.some((x) => p.ke.some((y) => x.hari === y.hari && x.mulai === y.mulai));
          const teks = (b: Blok[]) =>
            b
              .map((x) => {
                const lab = gantiLab && masalah.lab.find((l) => l.id === x.labId)?.nama;
                return labelPosisi(x.hari, x.mulai, x.durasi) + (lab ? ` di ${lab}` : "");
              })
              .join(" dan ");
          return (
            <li key={i}>
              <span className="font-medium">
                {masalah.mapel.find((m) => m.id === p.mapelId)?.nama} {masalah.kelas.find((k) => k.id === p.kelasId)?.nama}
              </span>
              <span className="block text-muted-foreground">{masalah.guru.find((g) => g.id === p.guruId)?.nama}</span>
              <span className="block">
                Dari {teks(p.dari)} ke <strong>{teks(p.ke)}</strong>
              </span>
            </li>
          );
        })}
      </ul>
      {isi.length > 6 && (
        <Button variant="link" className="mt-1 px-0" onClick={() => setSemua(!semua)}>
          {semua ? "Tampilkan sebagian" : `Tampilkan ${isi.length - 6} perubahan lainnya`}
        </Button>
      )}
    </div>
  );
}
