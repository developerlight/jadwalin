"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Copy, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Gagal, Halaman, Kosong, Memuat, pesanError } from "@/components/app/Halaman";
import { Pilih, type Opsi } from "@/components/app/Pilih";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";
import { bagiJp, type GuruInfo, type KelasInfo, type MapelInfo, type Tugas } from "@/lib/engine";
import { cn } from "@/lib/utils";

interface Data {
  tugas: Tugas[];
  guru: GuruInfo[];
  mapel: MapelInfo[];
  kelas: (KelasInfo & { kapasitas: number })[];
}
type Sisi = "kelas" | "guru";

export default function HalamanPenugasan() {
  const q = useQuery({ queryKey: ["penugasan"], queryFn: async () => (await axios.get("/api/penugasan")).data as Data });
  return (
    <Halaman izin="penugasan" judul="Penugasan Guru" keterangan="Tentukan guru yang mengajar tiap mapel di tiap kelas dan jumlah JP seminggu.">
      {q.isPending ? <Memuat /> : q.isError ? <Gagal error={q.error} ulangi={q.refetch} /> : <Isi data={q.data} />}
    </Halaman>
  );
}

const jumlah = (t: Tugas[]) => t.reduce((n, x) => n + x.jp, 0);

const teksTingkat = (k: KelasInfo) => `Tingkat ${k.tingkat}`;

function Isi({ data }: { data: Data }) {
  const kelola = usePermission().hasPermission("data.kelola");
  const [sisi, setSisi] = useState<Sisi>("kelas");
  const [pilihan, setPilihan] = useState<Record<Sisi, number | null>>(() => ({
    kelas: data.kelas[0]?.id ?? null,
    guru: data.guru[0]?.id ?? null,
  }));
  const [cari, setCari] = useState("");
  const [belumSaja, setBelumSaja] = useState(false);

  if (data.kelas.length === 0 || data.guru.length === 0 || data.mapel.length === 0)
    return <Kosong judul="Data belum lengkap" keterangan="Isi data kelas, guru, dan mata pelajaran lebih dulu, lalu kembali ke sini." />;

  // Pengurutan stabil, jadi urutan nama di dalam satu tingkat tetap.
  const kelasUrut = [...data.kelas].sort((a, b) => a.tingkat.localeCompare(b.tingkat, "id", { numeric: true }));
  const daftarDari = (s: Sisi) => (s === "kelas" ? kelasUrut : data.guru);
  const milik = (id: number, s: Sisi = sisi) => data.tugas.filter((t) => (s === "kelas" ? t.kelasId : t.guruId) === id);
  const belum = (x: Data["kelas"][number] | GuruInfo, s: Sisi = sisi) => {
    const jp = jumlah(milik(x.id, s));
    return "kapasitas" in x ? jp === 0 || jp > x.kapasitas : jp !== x.targetJp;
  };

  const daftar = daftarDari(sisi);
  const terpilih = daftar.find((x) => x.id === pilihan[sisi]) ?? daftar[0];
  const pilih = (id: number) => setPilihan((p) => ({ ...p, [sisi]: id }));
  const jumlahBelum = daftar.filter((x) => belum(x)).length;
  // Yang sedang dibuka tetap tampil walau sudah sesuai, agar tidak hilang saat baru diperbaiki.
  const tersaring = daftar.filter((x) => !belumSaja || x.id === terpilih.id || belum(x));
  const hasilCari = tersaring.filter((x) => `${x.nama} ${"kode" in x ? x.kode : ""}`.toLowerCase().includes(cari.trim().toLowerCase()));
  const kelompok = new Map<string, typeof hasilCari>();
  for (const x of hasilCari) {
    const g = "tingkat" in x ? teksTingkat(x) : "";
    kelompok.set(g, [...(kelompok.get(g) ?? []), x]);
  }

  /** Saat saringan dinyalakan, pindah ke yang pertama belum sesuai bila yang terbuka sudah sesuai. */
  const keBelum = (s: Sisi) => {
    const semua = daftarDari(s);
    const kini = semua.find((x) => x.id === pilihan[s]);
    const pertama = semua.find((x) => belum(x, s));
    if (pertama && !(kini && belum(kini, s))) setPilihan((p) => ({ ...p, [s]: pertama.id }));
  };

  return (
    <div className="space-y-4">
      <Tabs
        value={sisi}
        onValueChange={(v) => {
          setSisi(v as Sisi);
          setCari("");
          if (belumSaja) keBelum(v as Sisi);
        }}
      >
        <TabsList>
          <TabsTrigger value="kelas">Per kelas</TabsTrigger>
          <TabsTrigger value="guru">Per guru</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-2">
          <Input
            type="search"
            aria-label={`Cari ${sisi}`}
            placeholder={`Cari ${sisi}`}
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="hidden lg:block"
          />
          <div className="flex items-center gap-2">
            <Checkbox
              id="belum-sesuai"
              checked={belumSaja}
              onCheckedChange={(v) => {
                setBelumSaja(v === true);
                if (v === true) keBelum(sisi);
              }}
            />
            <Label htmlFor="belum-sesuai" className="min-h-10 flex-1 pointer-coarse:min-h-11">
              Belum sesuai saja ({jumlahBelum})
            </Label>
          </div>
          {belumSaja && jumlahBelum === 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              Semua {sisi} sudah sesuai.
            </p>
          )}
          <div className="lg:hidden">
            <Pilih
              aria-label={sisi === "kelas" ? "Pilih kelas" : "Pilih guru"}
              placeholder="Pilih"
              nilai={String(terpilih.id)}
              onUbah={(v) => v && pilih(Number(v))}
              opsi={tersaring.map((x) => ({
                value: String(x.id),
                label: x.nama,
                sub: `${jumlah(milik(x.id))}${"targetJp" in x ? ` dari ${x.targetJp}` : ""} JP${belum(x) ? ", belum sesuai" : ""}`,
                grup: "tingkat" in x ? teksTingkat(x) : undefined,
              }))}
            />
          </div>
          <div className="hidden max-h-[60dvh] overflow-y-auto rounded-lg border bg-card p-2 lg:block">
            {hasilCari.length === 0 && <p className="p-2 text-sm text-muted-foreground">Tidak ada yang cocok</p>}
            {[...kelompok].map(([grup, isiGrup]) => (
              <div key={grup} role={grup ? "group" : undefined} aria-label={grup || undefined}>
                {grup && <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted-foreground">{grup}</p>}
                <ul className="space-y-1">
                  {isiGrup.map((x) => {
                    const aktif = x.id === terpilih.id;
                    return (
                      <li key={x.id}>
                        <button
                          type="button"
                          aria-current={aktif}
                          onClick={() => pilih(x.id)}
                          className={cn(
                            "flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 py-1.5 text-left text-sm",
                            aktif ? "bg-accent font-semibold text-primary" : "hover:bg-accent",
                          )}
                        >
                          <span className={cn("min-w-0 break-words", aktif ? "font-bold" : "font-medium")}>{x.nama}</span>
                          <span className={cn("flex shrink-0 items-center gap-1 text-xs tabular-nums", belum(x) && "font-semibold text-kapur-teks")}>
                            {belum(x) && (
                              <>
                                <AlertTriangle className="size-3.5" aria-hidden />
                                <span className="sr-only">Belum sesuai: </span>
                              </>
                            )}
                            {jumlah(milik(x.id))}
                            {"targetJp" in x && `/${x.targetJp}`} JP
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <Rincian key={`${sisi}${terpilih.id}`} data={{ ...data, kelas: kelasUrut }} sisi={sisi} x={terpilih} tugas={milik(terpilih.id)} kelola={kelola} />
      </div>
    </div>
  );
}

function Rincian({ data, sisi, x, tugas, kelola }: { data: Data; sisi: Sisi; x: Data["kelas"][number] | GuruInfo; tugas: Tugas[]; kelola: boolean }) {
  const qc = useQueryClient();
  const [mapelId, setMapelId] = useState<string | null>(null);
  const [lawanId, setLawanId] = useState<string | null>(null);
  const [jp, setJp] = useState("");
  const [jpDiketik, setJpDiketik] = useState(false);
  const [salin, setSalin] = useState<string | null>(null);
  const [proses, setProses] = useState(false);

  const jalankan = async (f: () => Promise<unknown>, pesan?: string) => {
    setProses(true);
    try {
      await f();
      if (pesan) toast.success(pesan);
      return true;
    } catch (e) {
      toast.error(pesanError(e));
      return false;
    } finally {
      await Promise.all(["penugasan", "kesiapan", "jadwal", "master-guru", "master-kelas", "opsi"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      setProses(false);
    }
  };

  const jpGuru = (id: number) => jumlah(data.tugas.filter((t) => t.guruId === id));
  const opsiGuru: Opsi[] = data.guru.map((g) => ({ value: String(g.id), label: g.nama, sub: `${jpGuru(g.id)} dari ${g.targetJp} JP, maksimal ${g.maxJp} JP` }));
  const opsiKelas: Opsi[] = data.kelas.map((k) => ({
    value: String(k.id),
    label: k.nama,
    sub: `${jumlah(data.tugas.filter((t) => t.kelasId === k.id))} dari ${k.kapasitas} JP terisi`,
    grup: teksTingkat(k),
  }));

  // Mapel tidak punya jurusan, jadi "dipakai jurusan ini" dibaca dari penugasan kelas sejurusan.
  const kelasDari = (id: number) => data.kelas.find((k) => k.id === id)!;
  const opsiMapel = (): Opsi[] => {
    const peringkat = new Map<number, number>();
    if ("jurusanId" in x)
      for (const t of data.tugas) {
        const k = kelasDari(t.kelasId);
        if (k.jurusanId !== x.jurusanId) continue;
        peringkat.set(t.mapelId, Math.min(peringkat.get(t.mapelId) ?? 1, k.tingkat === x.tingkat ? 0 : 1));
      }
    return [...data.mapel]
      .sort((a, b) => (peringkat.get(a.id) ?? 2) - (peringkat.get(b.id) ?? 2))
      .map((m) => ({
        value: String(m.id),
        label: m.nama,
        sub: sisi === "kelas" && tugas.some((t) => t.mapelId === m.id) ? "Sudah ada di kelas ini" : m.kode,
        grup: peringkat.size === 0 ? undefined : peringkat.has(m.id) ? "Dipakai di jurusan ini" : "Mapel lain",
      }));
  };

  /** Isi awal JP, diambil dari kelas lain yang paling mirip karena JP satu mapel berbeda antar tingkat. */
  const contohJp = (mapel: string, kelasId: number | null) => {
    const tujuan = kelasId === null ? null : kelasDari(kelasId);
    const nilai = (t: Tugas) => {
      if (!tujuan) return 0;
      const k = kelasDari(t.kelasId);
      return (k.tingkat === tujuan.tingkat ? 2 : 0) + (k.jurusanId === tujuan.jurusanId ? 1 : 0);
    };
    const mirip = data.tugas
      .filter((t) => String(t.mapelId) === mapel && t.kelasId !== kelasId)
      .sort((a, b) => nilai(b) - nilai(a))[0];
    return String(mirip?.jp ?? data.mapel.find((m) => String(m.id) === mapel)?.durasiIdeal ?? "");
  };
  const total = jumlah(tugas);
  const batas = "kapasitas" in x ? x.kapasitas : x.targetJp;
  const belum = "kapasitas" in x ? total === 0 || total > batas : total !== batas;
  const nama = (t: Tugas) => ({
    mapel: data.mapel.find((m) => m.id === t.mapelId)!,
    lawan: sisi === "kelas" ? data.guru.find((g) => g.id === t.guruId)!.nama : data.kelas.find((k) => k.id === t.kelasId)!.nama,
  });

  const tambah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapelId || !lawanId || !jp) {
      toast.error(`Pilih mapel dan ${sisi === "kelas" ? "guru" : "kelas"}, lalu isi jumlah JP`);
      return;
    }
    const ok = await jalankan(() =>
      axios.post("/api/penugasan", {
        mapelId: Number(mapelId),
        jp: Number(jp),
        kelasId: sisi === "kelas" ? x.id : Number(lawanId),
        guruId: sisi === "kelas" ? Number(lawanId) : x.id,
      }),
    );
    if (!ok) return;
    if (sisi === "kelas") {
      setMapelId(null);
      setJp("");
      setJpDiketik(false);
    }
    setLawanId(null);
    document.getElementById("mapel")?.focus();
  };

  return (
    <div className="space-y-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-semibold break-words">{x.nama}</h2>
        <p className={cn("rounded-md border px-3 py-1.5 text-sm tabular-nums", belum ? "border-kapur-garis bg-kapur font-semibold text-kapur-teks" : "bg-muted")}>
          {belum && <AlertTriangle className="mr-1.5 inline size-4 align-text-bottom" aria-label="Belum sesuai" />}
          {sisi === "kelas"
            ? `${total} dari ${batas} JP seminggu terisi${total > batas ? `, kelebihan ${total - batas} JP` : ""}`
            : `${total} dari target ${batas} JP${total < batas ? `, kurang ${batas - total} JP` : total > batas ? `, lebih ${total - batas} JP` : ""}`}
        </p>
      </div>

      {tugas.length === 0 ? (
        <Kosong judul="Belum ada penugasan" keterangan={kelola ? "Tambahkan mapel pertama lewat isian di bawah." : undefined} />
      ) : (
        <ul className="divide-y rounded-md border">
          {tugas
            .map((t) => ({ t, ...nama(t) }))
            .sort((a, b) => a.mapel.nama.localeCompare(b.mapel.nama) || a.lawan.localeCompare(b.lawan, "id", { numeric: true }))
            .map(({ t, mapel, lawan }) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3 sm:gap-3 py-2">
                <div className="min-w-0 break-words text-sm">
                  <p className="font-medium">{mapel.nama}</p>
                  <p className="text-muted-foreground">{lawan}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2">
                    <InputJp
                      key={t.jp}
                      awal={t.jp}
                      label={`JP ${mapel.nama} ${lawan}`}
                      disabled={!kelola || proses}
                      simpan={(jpBaru) => jalankan(() => axios.put(`/api/penugasan/${t.id}`, { ...t, jp: jpBaru }), "JP disimpan")}
                    />
                    <span className="text-sm">JP</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{bagiJp(t.jp, mapel.durasiIdeal).join("+")}</p>
                </div>
                {kelola && (
                  <Button
                    variant="ghost"
                    size="icon"
                    data-ikon
                    disabled={proses}
                    aria-label={`Hapus penugasan ${mapel.nama} ${lawan}`}
                    onClick={() =>
                      jalankan(() => axios.delete(`/api/penugasan/${t.id}`)).then((ok) => {
                        if (ok)
                          toast.success(`${mapel.nama} ${lawan} dihapus`, {
                            action: { label: "Kembalikan", onClick: () => jalankan(() => axios.post("/api/penugasan", t)) },
                          });
                      })
                    }
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                )}
              </li>
            ))}
        </ul>
      )}

      {kelola && (
        <form onSubmit={tambah} className="grid items-end gap-3 rounded-md bg-muted p-3 sm:grid-cols-[1fr_1fr_6rem_auto]">
          <div className="space-y-1.5">
            <Label htmlFor="mapel">Mapel</Label>
            <Pilih
              id="mapel"
              placeholder="Pilih mapel"
              nilai={mapelId}
              onUbah={(v) => {
                setMapelId(v);
                if (v) setJp(contohJp(v, sisi === "kelas" ? x.id : lawanId ? Number(lawanId) : null));
                setJpDiketik(false);
              }}
              opsi={opsiMapel()}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lawan">{sisi === "kelas" ? "Guru" : "Kelas"}</Label>
            <Pilih id="lawan" placeholder={sisi === "kelas" ? "Pilih guru" : "Pilih kelas"} nilai={lawanId} onUbah={(v) => {
              setLawanId(v);
              if (sisi === "guru" && v && mapelId && !jpDiketik) setJp(contohJp(mapelId, Number(v)));
            }} opsi={sisi === "kelas" ? opsiGuru : opsiKelas} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="jp">JP/minggu</Label>
            <Input id="jp" type="number" inputMode="numeric" min={1} max={40} value={jp} onChange={(e) => {
              setJp(e.target.value);
              setJpDiketik(true);
            }} className="h-10 bg-background" />
          </div>
          <Button type="submit" disabled={proses} className="h-10">
            <Plus /> Tambah
          </Button>
        </form>
      )}

      {kelola && sisi === "kelas" && (
        <div className="flex flex-wrap items-end gap-3 border-t pt-4">
          <div className="min-w-52 flex-1 space-y-1.5 sm:max-w-xs">
            <Label htmlFor="salin">Salin penugasan dari kelas lain</Label>
            <Pilih id="salin" placeholder="Pilih kelas asal" nilai={salin} onUbah={setSalin} opsi={opsiKelas.filter((o) => o.value !== String(x.id))} />
          </div>
          <Button
            variant="outline"
            className="h-10"
            disabled={!salin || proses}
            onClick={async () => {
              const ok = await jalankan(async () => {
                const { data: h } = await axios.post("/api/penugasan/salin", { dariKelasId: Number(salin), keKelasId: x.id });
                toast.success(h.jumlah > 0 ? `${h.jumlah} mapel disalin` : "Semua mapel dari kelas itu sudah ada di sini");
              });
              if (ok) setSalin(null);
            }}
          >
            <Copy /> Salin mapel
          </Button>
        </div>
      )}
    </div>
  );
}

function InputJp({ awal, label, disabled, simpan }: { awal: number; label: string; disabled: boolean; simpan: (jp: number) => Promise<boolean> }) {
  const [nilai, setNilai] = useState(String(awal));
  const kirim = async () => {
    const n = Number(nilai);
    if (n === awal) return;
    if (!Number.isInteger(n) || n < 1 || !(await simpan(n))) setNilai(String(awal));
  };
  return (
    <Input
      aria-label={label}
      type="number"
      inputMode="numeric"
      min={1}
      max={40}
      value={nilai}
      disabled={disabled}
      onChange={(e) => setNilai(e.target.value)}
      onBlur={kirim}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="w-14 px-2 text-right sm:w-18"
    />
  );
}
