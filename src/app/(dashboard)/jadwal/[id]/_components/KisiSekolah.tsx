"use client";

import { X } from "lucide-react";
import { Kosong } from "@/components/app/Halaman";
import { Pilih } from "@/components/app/Pilih";
import { GAYA_PRIORITAS } from "@/components/app/Prioritas";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";
import { useOpsi } from "@/hooks/use-opsi";
import { hitungSlot, type Blok, type Masalah } from "@/lib/engine";
import { cn } from "@/lib/utils";
import { urutTingkat } from "./bersama";
import { PilihHari } from "@/components/app/PilihHari";

export interface SaringSekolah {
  tingkat: string | null;
  jurusan: string | null;
}
export const TANPA_SARING: SaringSekolah = { tingkat: null, jurusan: null };

/** Semua kelas dalam satu hari. Klik nama kelas untuk membuka jadwal mingguannya. */
export function KisiSekolah({
  masalah,
  bloks,
  hari,
  hariIni,
  onHari,
  buka,
  saring,
  onSaring,
}: {
  masalah: Masalah;
  bloks: Blok[];
  hari: number;
  hariIni: number;
  onHari: (hari: number) => void;
  buka: (kelasId: number) => void;
  saring: SaringSekolah;
  onSaring: (s: SaringSekolah) => void;
}) {
  const { tingkat, jurusan } = saring;
  const setTingkat = (v: string | null) => onSaring({ ...saring, tingkat: v });
  const setJurusan = (v: string | null) => onSaring({ ...saring, jurusan: v });
  // Nama jurusan hanya boleh dibaca oleh peran yang bisa melihat data sekolah.
  const bolehJurusan = usePermission().hasPermission("data.lihat");

  const h = masalah.hari.find((x) => x.hari === hari) ?? masalah.hari[0];
  const slot = hitungSlot(h);
  const isi = bloks.filter((b) => b.hari === h.hari);
  const mapel = new Map(masalah.mapel.map((m) => [m.id, m]));
  const guru = new Map(masalah.guru.map((g) => [g.id, g]));
  const lab = new Map(masalah.lab.map((l) => [l.id, l]));
  const semua = urutTingkat(masalah.kelas);
  const kelas = semua.filter((k) => (!tingkat || k.tingkat === tingkat) && (!jurusan || String(k.jurusanId) === jurusan));
  const hapusSaringan = () => onSaring(TANPA_SARING);

  return (
    <div className="space-y-3">
      <PilihHari hari={masalah.hari} nilai={h.hari} hariIni={hariIni} onUbah={onHari} />
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Pilih
          aria-label="Saring tingkat"
          className="sm:w-44"
          bolehKosong
          placeholder="Semua tingkat"
          nilai={tingkat}
          onUbah={setTingkat}
          opsi={[...new Set(semua.map((k) => k.tingkat))].map((t) => ({ value: t, label: `Tingkat ${t}` }))}
        />
        {bolehJurusan && <SaringJurusan kelas={masalah.kelas} nilai={jurusan} onUbah={setJurusan} />}
        {(tingkat || jurusan) && (
          <Button variant="ghost" onClick={hapusSaringan}>
            <X aria-hidden /> Hapus saringan
          </Button>
        )}
      </div>
      {kelas.length === 0 ? (
        <Kosong
          judul={semua.length === 0 ? "Belum ada kelas" : "Tidak ada kelas yang cocok"}
          aksi={
            semua.length > 0 && (
              <Button variant="outline" onClick={hapusSaringan}>
                Hapus saringan
              </Button>
            )
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {kelas.length} kelas. Klik nama kelas untuk membuka jadwal mingguannya.
          </p>
          <div className="relative max-h-[75dvh] overflow-auto">
            <table className="border-separate border-spacing-1 text-xs">
              <thead className="sticky top-0 z-20 bg-card">
                <tr>
                  <th className="sticky left-0 z-10 bg-card px-1 text-left ring-4 ring-card">JP</th>
                  {kelas.map((k) => (
                    <th key={k.id} className="bg-card p-0 ring-4 ring-card">
                      <button type="button" onClick={() => buka(k.id)} className="min-h-10 w-full pointer-coarse:min-h-11 min-w-28 rounded-md border bg-muted px-2 font-semibold hover:bg-accent hover:underline">
                        <span className="sr-only">Buka jadwal </span>
                        {k.nama}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slot.map((s, i) => (
                  <tr key={i}>
                    <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-card px-1 text-left font-medium tabular-nums ring-4 ring-card">
                      {s.jpKe !== null && <span className="block text-sm font-semibold">{s.jpKe}</span>}
                      {s.mulai}
                    </th>
                    {s.jpKe === null ? (
                      <td colSpan={kelas.length} className="rounded-md bg-kapur px-2 py-1 text-kapur-teks">
                        <span className="sticky left-16">
                          {s.nama || "Istirahat"} {s.mulai}-{s.selesai}
                        </span>
                      </td>
                    ) : (
                      kelas.map((k) => {
                        const jp = s.jpKe!;
                        const b = isi.find((x) => x.kelasId === k.id && x.mulai! <= jp && jp < x.mulai! + x.durasi);
                        if (!b) return <td key={k.id} className="rounded-md border border-dashed"><span className="sr-only">Kosong</span></td>;
                        if (b.mulai! < jp && slot[i - 1].jpKe !== null) return null;
                        let n = 1;
                        while (jp + n < b.mulai! + b.durasi && slot[i + n]?.jpKe != null) n++;
                        const m = mapel.get(b.mapelId);
                        return (
                          <td key={k.id} rowSpan={n} className={cn("rounded-md border px-2 py-1 align-top", GAYA_PRIORITAS[m?.prioritas ?? "SEDANG"])}>
                            <span className="block font-semibold">{m?.kode}</span>
                            <span className="block">{guru.get(b.guruId)?.kode}</span>
                            {b.labId !== null && <span className="block">{lab.get(b.labId)?.kode}</span>}
                          </td>
                        );
                      })
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function SaringJurusan({ kelas, nilai, onUbah }: { kelas: Masalah["kelas"]; nilai: string | null; onUbah: (v: string | null) => void }) {
  const dipakai = new Set(kelas.map((k) => String(k.jurusanId)));
  const opsi = useOpsi("jurusan").filter((o) => dipakai.has(o.value));
  if (opsi.length === 0) return null;
  return <Pilih aria-label="Saring jurusan" className="sm:w-64" bolehKosong placeholder="Semua jurusan" nilai={nilai} onUbah={onUbah} opsi={opsi} />;
}
