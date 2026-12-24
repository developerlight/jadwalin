"use client";

import { AlertTriangle, Lock } from "lucide-react";
import { Fragment, useMemo } from "react";
import { GAYA_PRIORITAS } from "@/components/app/Prioritas";
import {
  NAMA_HARI,
  jedaTertutup,
  jumlahJp,
  labelJp,
  labelPosisi,
  nilaiTujuan,
  rentangJam,
  susunKisi,
  type Blok,
  type Masalah,
  type Papan,
  type Tujuan,
} from "@/lib/engine";
import { cn } from "@/lib/utils";
import type { Sudut } from "./bersama";
import { PilihHari } from "@/components/app/PilihHari";
import { useLayarLebar } from "./use-layar";

interface Props {
  masalah: Masalah;
  papan: Papan;
  bloks: Blok[];
  sudut: Sudut;
  sumberId: number;
  nama: (b: Blok) => { mapel: string; kelas: string; guru: string; lab: string | null };
  dipilih: Blok | null;
  bentrok: Set<number>;
  bisaUbah: boolean;
  pilih: (id: number) => void;
  pindah: (b: Blok, hari: number, mulai: number, terisi: boolean) => void;
  /** Hari yang tampil di layar sempit. */
  hariAktif: number;
  hariIni: number;
  onHari: (hari: number) => void;
}

/**
 * Tabel mingguan. Saat satu mapel dipilih, setiap JP menjadi tombol tujuan di atas tabel.
 * Di layar sempit hanya satu hari yang tampil, dengan pilihan hari di atasnya.
 */
export function KisiMingguan({ masalah, papan, bloks, sudut, sumberId, nama, dipilih, bentrok, bisaUbah, pilih, pindah, hariAktif, hariIni, onHari }: Props) {
  const lebar = useLayarLebar();
  const hari = useMemo(() => (lebar ? masalah.hari : masalah.hari.filter((h) => h.hari === hariAktif)), [lebar, masalah.hari, hariAktif]);
  const baris = useMemo(() => susunKisi(hari, bloks), [hari, bloks]);
  const larangan = useMemo(
    () => new Set(masalah.larangan.filter((l) => l.tipe === sudut.toUpperCase() && l.refId === sumberId).map((l) => `${l.hari}:${l.jpKe}`)),
    [masalah.larangan, sudut, sumberId],
  );
  const tujuan = useMemo(() => {
    const peta = new Map<string, Tujuan>();
    if (!dipilih) return peta;
    for (const h of hari)
      for (let j = 1; j <= jumlahJp(h); j++) peta.set(`${h.hari}:${j}`, nilaiTujuan(papan, dipilih.id, h.hari, j));
    return peta;
  }, [dipilih, hari, papan]);

  const tanpaTujuan = !lebar && dipilih !== null && bisaUbah && ![...tujuan.values()].some((t) => t.status === "KOSONG" || t.status === "TERISI");

  return (
    <div className="space-y-3">
      {!lebar && <PilihHari hari={masalah.hari} nilai={hariAktif} hariIni={hariIni} onUbah={onHari} />}
      {tanpaTujuan && (
        <p role="status" className="rounded-md border border-kapur-garis bg-kapur p-3 text-sm text-kapur-teks">
          Tidak ada tujuan di hari {NAMA_HARI[hariAktif]}. Pilih hari lain.
        </p>
      )}
      <div className="relative -mx-3 overflow-x-auto px-3 pb-1 md:mx-0 md:px-0.5">
        <div
          className="grid min-w-fit gap-1 text-sm"
          style={{
            gridTemplateColumns: `2.25rem repeat(${hari.length}, minmax(8.5rem, 1fr))`,
            gridTemplateRows: `auto ${baris.map((b) => (b.tipe === "JP" ? "minmax(3.25rem, auto)" : "auto")).join(" ")}`,
          }}
        >
          <div className="sticky left-0 z-20 flex items-center justify-center bg-card text-xs font-semibold text-muted-foreground" style={{ gridArea: "1 / 1" }}>
            JP
          </div>
          {hari.map((h, d) => (
            <h3 key={h.hari} className="rounded-md border bg-muted py-2 text-center font-semibold" style={{ gridArea: `1 / ${d + 2}` }}>
              {NAMA_HARI[h.hari]}
              {h.hari === hariIni && <span className="block text-xs font-medium text-primary">Hari ini</span>}
            </h3>
          ))}
          {baris.map((b, i) => {
            const r = i + 2;
            if (b.tipe === "JEDA")
              return (
                <Fragment key={`j${b.setelah}`}>
                  {b.sel.map((s, d) =>
                    s ? (
                      <div
                        key={d}
                        className="rounded-md bg-kapur px-2 py-1 text-center text-xs text-kapur-teks"
                        style={{ gridArea: `${r} / ${d + 2}` }}
                      >
                        {s.nama} <span className="whitespace-nowrap tabular-nums">{s.jam}</span>
                      </div>
                    ) : jedaTertutup(hari[d], bloks, b.setelah) ? null : (
                      <div key={d} style={{ gridArea: `${r} / ${d + 2}` }} />
                    ),
                  )}
                </Fragment>
              );
            return (
              <Fragment key={b.jp}>
                <div
                  className="sticky left-0 z-20 flex items-center justify-center rounded-md bg-muted text-sm font-semibold tabular-nums"
                  style={{ gridArea: `${r} / 1` }}
                >
                  <span className="sr-only">JP </span>
                  {b.jp}
                </div>
                {b.sel.map((s, d) => {
                  const h = hari[d];
                  const letak = `${r} / ${d + 2}`;
                  const t = tujuan.get(`${h.hari}:${b.jp}`);
                  return (
                    <Fragment key={d}>
                      {s.jenis === "KOSONG" && (
                        <div
                          className={cn(
                            "flex items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground",
                            larangan.has(`${h.hari}:${b.jp}`) && "border-solid bg-muted",
                          )}
                          style={{ gridArea: letak }}
                        >
                          {larangan.has(`${h.hari}:${b.jp}`) ? "Tidak tersedia" : <span className="sr-only">Kosong</span>}
                        </div>
                      )}
                      {s.jenis === "BLOK" && (
                        <KartuBlok
                          blok={s.blok}
                          jam={rentangJam(h, s.mulai, s.durasi)}
                          gridArea={`${r} / ${d + 2} / span ${s.rentang}`}
                          prioritas={masalah.mapel.find((m) => m.id === s.blok.mapelId)?.prioritas ?? "SEDANG"}
                          nama={nama(s.blok)}
                          sudut={sudut}
                          terpilih={dipilih?.id === s.blok.id}
                          ringkas={dipilih !== null}
                          bentrok={bentrok.has(s.blok.id)}
                          bisaUbah={bisaUbah}
                          pilih={pilih}
                        />
                      )}
                      {dipilih && t && t.status !== "TIDAK_BISA" && t.status !== "ASAL" && (
                        <button
                          type="button"
                          disabled={!bisaUbah}
                          aria-label={`Pindah ke ${labelPosisi(h.hari, b.jp, dipilih.durasi)}, ${t.status === "KOSONG" ? "kosong" : `perlu menggeser ${t.terdampak.length} jadwal`}`}
                          title={`${NAMA_HARI[h.hari]} ${labelJp(b.jp, dipilih.durasi)}`}
                          onClick={() => pindah(dipilih, h.hari, b.jp, t.status === "TERISI")}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.currentTarget.dataset.atas = "1";
                          }}
                          onDragLeave={(e) => delete e.currentTarget.dataset.atas}
                          onDrop={(e) => {
                            e.preventDefault();
                            delete e.currentTarget.dataset.atas;
                            pindah(dipilih, h.hari, b.jp, t.status === "TERISI");
                          }}
                          className={cn(
                            "z-10 flex items-end justify-end rounded-md border-2 p-0.5 text-xs font-semibold",
                            t.status === "KOSONG"
                              ? "border-primary bg-primary/15 hover:bg-primary/35 data-atas:bg-primary/45"
                              : "border-dashed border-kapur-garis hover:bg-kapur-garis/30 data-atas:bg-kapur-garis/40",
                          )}
                          style={{ gridArea: letak }}
                        >
                          <span
                            className={cn(
                              "rounded-sm px-1.5 py-0.5",
                              t.status === "KOSONG" ? "border border-primary bg-accent text-primary" : "bg-kapur text-kapur-teks",
                            )}
                          >
                            {t.status === "KOSONG" ? "Kosong" : `Geser ${t.terdampak.length}`}
                          </span>
                        </button>
                      )}
                    </Fragment>
                  );
                })}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function KartuBlok({
  blok,
  jam,
  gridArea,
  prioritas,
  nama,
  sudut,
  terpilih,
  ringkas,
  bentrok,
  bisaUbah,
  pilih,
}: {
  blok: Blok;
  jam: string;
  gridArea: string;
  prioritas: keyof typeof GAYA_PRIORITAS;
  nama: { mapel: string; kelas: string; guru: string; lab: string | null };
  sudut: Sudut;
  terpilih: boolean;
  ringkas: boolean;
  bentrok: boolean;
  bisaUbah: boolean;
  pilih: (id: number) => void;
}) {
  const isi = (
    <>
      <span className="flex items-start justify-between gap-1">
        <span className="font-semibold leading-tight">{nama.mapel}</span>
        {blok.terkunci && <Lock className="size-3.5 shrink-0" aria-label="Terkunci" />}
        {bentrok && <AlertTriangle className="size-4 shrink-0 text-destructive" aria-label="Bentrok" />}
      </span>
      {sudut !== "kelas" && <span className="text-xs">{nama.kelas}</span>}
      {sudut !== "guru" && <span className="text-xs">{nama.guru}</span>}
      <span className={cn("text-xs", ringkas && "invisible")}>
        <span className="tabular-nums">{jam}</span>
        {sudut !== "lab" && nama.lab && `, ${nama.lab}`}
      </span>
    </>
  );
  const kelas = cn(
    "flex min-w-0 flex-col gap-0.5 rounded-md border px-2 py-1.5 text-left",
    GAYA_PRIORITAS[prioritas],
    bentrok && "border-2 border-destructive",
    terpilih && "outline-3 outline-offset-1 outline-kapur-garis",
  );
  if (!bisaUbah)
    return (
      <div className={kelas} style={{ gridArea }}>
        {isi}
      </div>
    );
  return (
    <button
      type="button"
      aria-pressed={terpilih}
      draggable={!blok.terkunci}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(blok.id));
        // Tombol tujuan dimunculkan setelah gambar seret dibuat, supaya Chrome tidak membatalkan seretan.
        setTimeout(() => pilih(blok.id));
      }}
      onClick={() => pilih(blok.id)}
      className={cn(kelas, "hover:brightness-95 dark:hover:brightness-125")}
      style={{ gridArea }}
    >
      {isi}
    </button>
  );
}
