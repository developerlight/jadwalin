"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, X } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { Gagal, Kosong, Memuat, pesanError } from "@/components/app/Halaman";
import { PilihHari } from "@/components/app/PilihHari";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import axios from "@/lib/axios";
import { NAMA_HARI, hitungSlot, jumlahJp, type HariWaktu, type TipeSumber } from "@/lib/engine";
import { cn } from "@/lib/utils";

export function TombolKetersediaan({ tipe, id, nama }: { tipe: TipeSumber; id: number; nama: string }) {
  const [buka, setBuka] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={tombol} variant="ghost" size="sm" onClick={() => setBuka(true)} aria-label={`Atur waktu ${nama}`}>
        <CalendarClock /> Atur waktu
      </Button>
      {buka && <Isi tipe={tipe} id={id} nama={nama} tutup={() => setBuka(false)} kembali={() => tombol.current?.focus()} />}
    </>
  );
}

function Isi({ tipe, id, nama, tutup, kembali }: { tipe: TipeSumber; id: number; nama: string; tutup: () => void; kembali: () => void }) {
  const q = useQuery({
    queryKey: ["larangan", tipe, id],
    queryFn: async () =>
      (await axios.get("/api/larangan", { params: { tipe, refId: id } })).data as {
        hari: HariWaktu[];
        slot: { hari: number; jpKe: number }[];
      },
    gcTime: 0,
    staleTime: 0,
    // Muat ulang otomatis akan membuang tanda yang belum disimpan.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <Dialog open onOpenChange={(o) => !o && tutup()}>
      <DialogContent
        className="max-h-[92dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto p-3 sm:max-w-3xl sm:p-6"
        // Dialog ini tanpa DialogTrigger, jadi fokus dikembalikan sendiri.
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          kembali();
        }}
      >
        <DialogHeader>
          <DialogTitle className="break-words px-6 leading-snug sm:pl-0">Waktu {nama}</DialogTitle>
          <DialogDescription>
            Klik jam yang tidak bisa dipakai. Klik nama hari untuk menandai satu hari penuh. Dengan keyboard, pindah antar jam memakai tombol panah.
          </DialogDescription>
        </DialogHeader>
        {q.isPending || q.isFetching ? (
          <Memuat />
        ) : q.isError ? (
          <Gagal error={q.error} ulangi={q.refetch} />
        ) : q.data.hari.length === 0 ? (
          <Kosong judul="Jam sekolah belum diatur" keterangan="Buka menu Jam Sekolah dan aktifkan minimal satu hari." />
        ) : (
          <Kisi tipe={tipe} id={id} nama={nama} hari={q.data.hari} awal={q.data.slot} tutup={tutup} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Kisi({ tipe, id, nama, hari, awal, tutup }: { tipe: TipeSumber; id: number; nama: string; hari: HariWaktu[]; awal: { hari: number; jpKe: number }[]; tutup: () => void }) {
  const qc = useQueryClient();
  const [tutupSet, setTutupSet] = useState(() => new Set(awal.map((s) => `${s.hari}:${s.jpKe}`)));
  const [proses, setProses] = useState(false);
  const maks = Math.max(...hari.map(jumlahJp));

  const balik = (kunci: string[]) =>
    setTutupSet((s) => {
      const n = new Set(s);
      const semua = kunci.every((k) => n.has(k));
      kunci.forEach((k) => (semua ? n.delete(k) : n.add(k)));
      return n;
    });

  // Satu sel saja yang bisa dicapai Tab, sisanya dengan panah. jp 0 adalah kepala hari.
  // Di ponsel, hari pada sel ini juga menentukan kolom yang tampil.
  const [fokus, setFokus] = useState(() => ({ d: Math.max(hari.findIndex((h) => jumlahJp(h) > 0), 0), jp: 1 }));
  const tabel = useRef<HTMLTableElement>(null);
  const kunciHari = (h: HariWaktu) => Array.from({ length: jumlahJp(h) }, (_, i) => `${h.hari}:${i + 1}`);
  const jepit = (d: number, jp: number) => ({ d, jp: Math.min(jp, jumlahJp(hari[d])) });

  const pindah = (e: React.KeyboardEvent) => {
    let { d, jp } = fokus;
    if (e.key === "ArrowLeft") d--;
    else if (e.key === "ArrowRight") d++;
    else if (e.key === "ArrowUp") jp--;
    else if (e.key === "ArrowDown") jp++;
    else if (e.key === "Home") jp = 0;
    else if (e.key === "End") jp = maks;
    else return;
    e.preventDefault();
    const baru = jepit(Math.min(Math.max(d, 0), hari.length - 1), Math.max(jp, 0));
    // Kolom tujuan harus sudah tampil sebelum bisa menerima fokus.
    flushSync(() => setFokus(baru));
    tabel.current?.querySelector<HTMLButtonElement>(`[data-sel="${baru.d}:${baru.jp}"]`)?.focus();
  };
  const sel = (d: number, jp: number) => ({
    "data-sel": `${d}:${jp}`,
    tabIndex: fokus.d === d && fokus.jp === jp ? 0 : -1,
    onFocus: () => setFokus({ d, jp }),
  });

  const simpan = async () => {
    setProses(true);
    try {
      const slot = [...tutupSet].map((k) => {
        const [h, j] = k.split(":").map(Number);
        return { hari: h, jpKe: j };
      });
      await axios.put("/api/larangan", { tipe, refId: id, slot });
      qc.invalidateQueries({ queryKey: ["kesiapan"] });
      qc.invalidateQueries({ queryKey: ["penugasan"] });
      qc.invalidateQueries({ queryKey: ["jadwal"] });
      toast.success(`Waktu ${nama} disimpan`);
      tutup();
    } catch (e) {
      toast.error(pesanError(e));
    } finally {
      setProses(false);
    }
  };

  return (
    <>
      <PilihHari
        className="sm:hidden"
        hari={hari}
        nilai={hari[fokus.d].hari}
        onUbah={(x) => setFokus(jepit(hari.findIndex((h) => h.hari === x), Math.max(fokus.jp, 1)))}
        keterangan={(h) => {
          const jumlah = kunciHari(h).filter((k) => tutupSet.has(k)).length;
          return jumlah ? `${jumlah} ditutup` : "Terbuka";
        }}
      />

      <div className="relative min-w-0 sm:overflow-x-auto">
        <table
          ref={tabel}
          role="grid"
          aria-label={`Waktu ${nama}`}
          onKeyDown={pindah}
          className="w-full table-fixed border-separate border-spacing-1 text-sm sm:min-w-[32rem]"
        >
          <thead>
            <tr>
              <th className="w-10 text-xs font-medium text-muted-foreground">JP</th>
              {hari.map((h, d) => {
                const kunci = kunciHari(h);
                const penuh = kunci.length > 0 && kunci.every((k) => tutupSet.has(k));
                return (
                  <th key={h.hari} className={cn("p-0", fokus.d !== d && "hidden sm:table-cell")}>
                    <button
                      type="button"
                      {...sel(d, 0)}
                      aria-label={`${NAMA_HARI[h.hari]}, ${penuh ? "buka" : "tutup"} seharian`}
                      className="min-h-11 w-full scroll-mb-28 rounded-md border font-semibold hover:bg-accent sm:border-transparent"
                      onClick={() => balik(kunci)}
                    >
                      <span className="sm:hidden">
                        {penuh ? "Buka" : "Tutup"} seharian {NAMA_HARI[h.hari]}
                      </span>
                      <span className="hidden sm:inline">{NAMA_HARI[h.hari]}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: maks }, (_, i) => i + 1).map((jp) => (
              <tr key={jp}>
                <th className="text-xs font-medium text-muted-foreground">{jp}</th>
                {hari.map((h, d) => {
                  const s = hitungSlot(h).find((x) => x.jpKe === jp);
                  const sembunyi = fokus.d !== d && "hidden sm:table-cell";
                  if (!s) return <td key={h.hari} className={cn(sembunyi)} />;
                  const k = `${h.hari}:${jp}`;
                  const ditutup = tutupSet.has(k);
                  return (
                    <td key={h.hari} className={cn("p-0", sembunyi)}>
                      <button
                        type="button"
                        {...sel(d, jp)}
                        aria-pressed={ditutup}
                        aria-label={`${NAMA_HARI[h.hari]} JP ${jp}, ${s.mulai}, ${ditutup ? "tidak bisa dipakai" : "tersedia"}`}
                        onClick={() => balik([k])}
                        className={cn(
                          "flex min-h-11 w-full scroll-mb-28 items-center justify-center gap-1 rounded-md border border-input px-0.5 text-xs",
                          ditutup ? "border-kapur-garis bg-kapur font-semibold text-kapur-teks" : "bg-background hover:bg-accent",
                        )}
                      >
                        {ditutup ? (
                          <>
                            <X className="size-3.5 shrink-0" aria-hidden /> Tidak bisa
                          </>
                        ) : (
                          s.mulai
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sticky -bottom-3 z-10 space-y-2 border-t bg-background py-3 sm:-bottom-6">
        <p role="status" className="text-sm text-muted-foreground">
          {tutupSet.size ? `${tutupSet.size} JP ditandai tidak bisa dipakai` : "Semua JP bisa dipakai"}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => setTutupSet(new Set())} disabled={tutupSet.size === 0}>
            Buka semua waktu
          </Button>
          <Button onClick={simpan} disabled={proses}>
            {proses ? "Menyimpan..." : "Simpan waktu"}
          </Button>
        </DialogFooter>
      </div>
    </>
  );
}
