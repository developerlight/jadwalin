"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Gagal, Halaman, Kosong, Memuat, pesanError } from "@/components/app/Halaman";
import { JagaPerubahan } from "@/components/app/JagaPerubahan";
import { PilihBanyak } from "@/components/app/Pilih";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";
import { NAMA_HARI, hitungSlot, jumlahJp, type Slot, type TipeSlot } from "@/lib/engine";
import { cn } from "@/lib/utils";

interface Hari {
  hari: number;
  aktif: boolean;
  jamMulai: string;
  slots: Slot[];
}

const BARU: Record<TipeSlot, Slot> = {
  JP: { tipe: "JP", durasi: 45 },
  ISTIRAHAT: { tipe: "ISTIRAHAT", nama: "Istirahat", durasi: 15 },
  KEGIATAN: { tipe: "KEGIATAN", nama: "Kegiatan", durasi: 45 },
};

/** Ringkasan satu hari di kartu pemilih hari. */
function RingkasanHari({ h }: { h: Hari }) {
  if (!h.aktif) return <span className="text-sm text-muted-foreground">Libur</span>;
  const slot = h.jamMulai ? hitungSlot(h) : [];
  if (slot.length === 0) return <span className="text-sm text-muted-foreground">{h.jamMulai ? "Belum ada isi" : "Jam mulai belum diisi"}</span>;
  const istirahat = slot.filter((s) => s.tipe === "ISTIRAHAT");
  return (
    <span className="block space-y-1 text-xs font-normal tabular-nums">
      <span className="block text-sm font-semibold">{jumlahJp(h)} JP</span>
      <span className="block">
        <span className="block text-muted-foreground">Mulai sampai selesai</span>
        <span className="block">
          {slot[0].mulai}-{slot[slot.length - 1].selesai}
        </span>
      </span>
      <span className="block">
        <span className="block text-muted-foreground">Istirahat</span>
        {istirahat.length === 0 ? (
          <span className="block">Tidak ada</span>
        ) : (
          istirahat.map((s, i) => (
            <span key={i} className="block">
              {s.mulai}-{s.selesai}
            </span>
          ))
        )}
      </span>
    </span>
  );
}

export default function HalamanJamSekolah() {
  const q = useQuery({
    queryKey: ["jam-sekolah"],
    queryFn: async () => (await axios.get("/api/jam-sekolah")).data.data as Hari[],
  });
  return (
    <Halaman
      izin="jam_sekolah"
      judul="Jam Sekolah"
      keterangan="Susun JP, istirahat, dan kegiatan seperti upacara. Jam mulai dan selesai dihitung otomatis dari durasinya."
    >
      {q.isPending ? <Memuat /> : q.isError ? <Gagal error={q.error} ulangi={q.refetch} /> : <Penyunting awal={q.data} />}
    </Halaman>
  );
}

function Penyunting({ awal }: { awal: Hari[] }) {
  const qc = useQueryClient();
  const kelola = usePermission().hasPermission("data.kelola");
  const [data, setData] = useState<Hari[]>(() =>
    [1, 2, 3, 4, 5, 6, 7].map(
      (hari) => {
        const h = awal.find((x) => x.hari === hari);
        return h ? { hari, aktif: h.aktif, jamMulai: h.jamMulai, slots: h.slots } : { hari, aktif: false, jamMulai: "07:00", slots: [] };
      },
    ),
  );
  const [pilih, setPilih] = useState(1);
  const [berubah, setBerubah] = useState(false);
  const [proses, setProses] = useState(false);
  const [salinKe, setSalinKe] = useState<string[]>([]);
  const h = data[pilih - 1];
  const hariIni = new Date().getDay() || 7;
  const terhitung = hitungSlot({ ...h, jamMulai: h.jamMulai || "07:00" });

  const ubah = (isi: Partial<Hari>) => {
    setData((d) => d.map((x) => (x.hari === pilih ? { ...x, ...isi } : x)));
    setBerubah(true);
  };
  const ubahSlot = (i: number, isi: Partial<Slot>) => ubah({ slots: h.slots.map((s, n) => (n === i ? { ...s, ...isi } : s)) });
  const geser = (i: number, ke: number) => {
    const s = [...h.slots];
    [s[i], s[ke]] = [s[ke], s[i]];
    ubah({ slots: s });
  };

  const simpan = async () => {
    setProses(true);
    try {
      await axios.put("/api/jam-sekolah", data);
      setBerubah(false);
      await qc.invalidateQueries();
      toast.success("Jam sekolah disimpan");
    } catch (e) {
      toast.error(pesanError(e));
    } finally {
      setProses(false);
    }
  };

  return (
    <>
      <JagaPerubahan aktif={berubah} />
      <Tabs
        value={String(pilih)}
        onValueChange={(v) => {
          setPilih(Number(v));
          setSalinKe([]);
        }}
        className="gap-5"
      >
        <TabsList
          aria-label="Ringkasan seminggu, pilih hari untuk mengubah susunannya"
          className="grid w-full grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] items-stretch gap-2 bg-transparent p-0 group-data-[orientation=horizontal]/tabs:h-auto"
        >
          {data.map((x) => (
            <TabsTrigger
              key={x.hari}
              value={String(x.hari)}
              className="h-auto min-w-0 flex-col items-start justify-start gap-1 whitespace-normal border-border bg-card p-2.5 text-left text-foreground"
            >
              <span className="flex w-full flex-wrap items-center justify-between gap-1">
                <span className="font-semibold">{NAMA_HARI[x.hari]}</span>
                {x.hari === hariIni && <span className="text-xs font-medium text-primary">Hari ini</span>}
              </span>
              <RingkasanHari h={x} />
            </TabsTrigger>
          ))}
        </TabsList>

        {data.map((x) => (
          <TabsContent key={x.hari} value={String(x.hari)}>
            {x.hari === pilih && (
              <fieldset disabled={!kelola} className="min-w-0 space-y-4 rounded-lg border bg-card p-4 [&_button]:scroll-mb-24 [&_input]:scroll-mb-24">
                <legend className="sr-only">Susunan hari {NAMA_HARI[pilih]}</legend>
                <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                  <div className="flex min-h-11 items-center gap-3">
                    <Switch id="aktif" checked={h.aktif} onCheckedChange={(aktif) => ubah({ aktif })} />
                    <Label htmlFor="aktif">{NAMA_HARI[pilih]} hari sekolah</Label>
                  </div>
                  {h.aktif && (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="jamMulai">Jam mulai</Label>
                        <Input id="jamMulai" type="time" value={h.jamMulai} onChange={(e) => ubah({ jamMulai: e.target.value })} className="w-32" />
                      </div>
                      <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto sm:min-w-64 sm:max-w-md sm:flex-1">
                        <div className="min-w-40 flex-1 space-y-1.5">
                          <Label htmlFor="salin">Salin susunan ini ke</Label>
                          <PilihBanyak
                            id="salin"
                            placeholder="Pilih hari"
                            opsi={data.filter((x) => x.hari !== pilih).map((x) => ({ value: String(x.hari), label: NAMA_HARI[x.hari] }))}
                            nilai={salinKe}
                            onUbah={setSalinKe}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-10"
                          disabled={salinKe.length === 0}
                          onClick={() => {
                            setData((d) => d.map((x) => (salinKe.includes(String(x.hari)) ? { ...x, aktif: true, jamMulai: h.jamMulai, slots: h.slots.map((s) => ({ ...s })) } : x)));
                            setBerubah(true);
                            toast.success(`Susunan disalin ke ${salinKe.map((x) => NAMA_HARI[Number(x)]).join(", ")}. Simpan untuk menerapkan.`);
                            setSalinKe([]);
                          }}
                        >
                          Salin susunan
                        </Button>
                      </div>
                    </>
                  )}
                </div>

                {!h.aktif ? (
                  <Kosong judul={`${NAMA_HARI[pilih]} libur`} keterangan="Aktifkan hari ini bila ada kegiatan belajar." />
                ) : (
                  <>
                    {h.slots.length === 0 && <Kosong judul="Belum ada isi" keterangan="Tambahkan JP, istirahat, atau kegiatan." />}
                    <ol className="@container space-y-2">
                      {h.slots.map((s, i) => {
                        const t = terhitung[i];
                        const label = s.tipe === "JP" ? `JP ${t.jpKe}` : s.tipe === "ISTIRAHAT" ? "Istirahat" : "Kegiatan";
                        return (
                          <li
                            key={i}
                            className={cn(
                              "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-md border px-3 py-2 @xl:grid-cols-[5rem_7.5rem_1fr_9rem_auto]",
                              s.tipe !== "JP" && "border-kapur-garis bg-kapur text-kapur-teks",
                            )}
                          >
                            <span className="order-1 text-sm font-semibold @xl:order-none">{label}</span>
                            <span className="order-3 text-sm tabular-nums @xl:order-none">
                              {t.mulai}-{t.selesai}
                            </span>
                            <div className={cn("order-5 col-span-2 min-w-0 @xl:order-none @xl:col-span-1", s.tipe === "JP" && "hidden @xl:block")}>
                              {s.tipe !== "JP" && (
                                <Input
                                  aria-label={`Nama ${label.toLowerCase()} baris ${i + 1}`}
                                  value={s.nama ?? ""}
                                  maxLength={40}
                                  onChange={(e) => ubahSlot(i, { nama: e.target.value })}
                                  className="bg-background text-foreground"
                                />
                              )}
                            </div>
                            <div className="order-4 flex items-center justify-end gap-2 @xl:order-none">
                              <Input
                                aria-label={`Durasi ${label} baris ${i + 1} dalam menit`}
                                type="number"
                                inputMode="numeric"
                                min={5}
                                max={240}
                                value={s.durasi || ""}
                                onChange={(e) => ubahSlot(i, { durasi: Number(e.target.value) })}
                                className="w-20 bg-background text-foreground"
                              />
                              <span className="text-sm">menit</span>
                            </div>
                            <div className="order-2 flex justify-end @xl:order-none">
                              <Button type="button" variant="ghost" size="icon" data-ikon disabled={i === 0} onClick={() => geser(i, i - 1)} aria-label={`Naikkan ${label} baris ${i + 1}`}>
                                <ArrowUp />
                              </Button>
                              <Button type="button" variant="ghost" size="icon" data-ikon disabled={i === h.slots.length - 1} onClick={() => geser(i, i + 1)} aria-label={`Turunkan ${label} baris ${i + 1}`}>
                                <ArrowDown />
                              </Button>
                              <Button type="button" variant="ghost" size="icon" data-ikon onClick={() => ubah({ slots: h.slots.filter((_, n) => n !== i) })} aria-label={`Hapus ${label} baris ${i + 1}`}>
                                <Trash2 className="text-destructive" />
                              </Button>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                    <div className="flex flex-wrap gap-2">
                      {(["JP", "ISTIRAHAT", "KEGIATAN"] as const).map((tipe) => {
                        const terakhir = [...h.slots].reverse().find((s) => s.tipe === "JP");
                        return (
                          <Button
                            key={tipe}
                            type="button"
                            variant="outline"
                            disabled={h.slots.length >= 30}
                            onClick={() => ubah({ slots: [...h.slots, tipe === "JP" && terakhir ? { ...terakhir } : { ...BARU[tipe] }] })}
                          >
                            <Plus /> {tipe === "JP" ? "JP" : tipe === "ISTIRAHAT" ? "Istirahat" : "Kegiatan"}
                          </Button>
                        );
                      })}
                    </div>
                  </>
                )}
              </fieldset>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {kelola && (
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
          <p className="text-sm" role="status">
            {berubah ? "Ada perubahan yang belum disimpan" : "Semua perubahan tersimpan"}
          </p>
          <Button onClick={simpan} disabled={!berubah || proses}>
            {proses ? "Menyimpan..." : "Simpan jam sekolah"}
          </Button>
        </div>
      )}
    </>
  );
}
