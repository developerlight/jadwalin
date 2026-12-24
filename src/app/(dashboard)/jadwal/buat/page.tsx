"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { id as lokal } from "date-fns/locale";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Gagal, Halaman, Memuat } from "@/components/app/Halaman";
import { DaftarTemuan, useKesiapan } from "@/components/app/Kesiapan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import axios from "@/lib/axios";
import { cn } from "@/lib/utils";

const LAMA = [
  { detik: 8, label: "Cepat", ket: "8 detik, untuk mencoba data" },
  { detik: 20, label: "Biasa", ket: "20 detik, cocok untuk kebanyakan sekolah" },
  { detik: 60, label: "Teliti", ket: "60 detik, jeda guru lebih sedikit" },
];

interface Maju {
  tahap: "MENYUSUN" | "MERAPIKAN";
  jpTerjadwal: number;
  jpTotal: number;
}

export default function HalamanBuat() {
  return (
    <Suspense fallback={<Memuat />}>
      <Halaman izin="jadwal.kelola" judul="Buat Jadwal" keterangan="Periksa data, pilih lama pencarian, lalu susun jadwalnya.">
        <Isi />
      </Halaman>
    </Suspense>
  );
}

function Isi() {
  const router = useRouter();
  const qc = useQueryClient();
  const dasarId = Number(useSearchParams().get("dasar")) || null;
  const k = useKesiapan();
  const dasar = useQuery({
    queryKey: ["jadwal", dasarId],
    queryFn: async () => (await axios.get(`/api/jadwal/${dasarId}`)).data,
    enabled: !!dasarId,
  });
  const [nama, setNama] = useState(() => `Jadwal ${format(new Date(), "d MMMM yyyy HH.mm", { locale: lokal })}`);
  const [detik, setDetik] = useState(20);
  const [maju, setMaju] = useState<Maju | null>(null);
  const [lewat, setLewat] = useState(0);
  const batal = useRef<AbortController | null>(null);
  const berjalan = maju !== null;

  useEffect(() => {
    if (!berjalan) return;
    const mulai = Date.now();
    const t = setInterval(() => setLewat((Date.now() - mulai) / 1000), 250);
    return () => clearInterval(t);
  }, [berjalan]);
  useEffect(() => () => batal.current?.abort(), []);

  if (k.isPending) return <Memuat teks="Memeriksa data..." />;
  if (k.isError) return <Gagal error={k.error} ulangi={k.refetch} />;
  const error = k.data.temuan.filter((t) => t.tingkat === "ERROR").length;
  const bisa = k.data.jumlah.hari > 0 && k.data.jumlah.penugasan > 0;
  const terkunci = dasar.data?.bloks.filter((b: any) => b.terkunci).length ?? 0;

  const susun = async (e: React.FormEvent) => {
    e.preventDefault();
    setLewat(0);
    setMaju({ tahap: "MENYUSUN", jpTerjadwal: 0, jpTotal: k.data.jumlah.jp });
    batal.current = new AbortController();
    try {
      const r = await fetch("/api/jadwal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, detik, dasarId }),
        signal: batal.current.signal,
      });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.error ?? "Jadwal gagal disusun. Coba lagi.");
      const baca = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let sisa = "";
      for (;;) {
        const { done, value } = await baca.read();
        if (done) break;
        const baris = (sisa + value).split("\n");
        sisa = baris.pop()!;
        for (const x of baris.filter(Boolean).map((b) => JSON.parse(b))) {
          if (x.error) throw new Error(x.error);
          if (x.id) {
            await qc.invalidateQueries({ queryKey: ["jadwal"] });
            router.push(`/jadwal/${x.id}`);
            return;
          }
          setMaju(x);
        }
      }
      throw new Error("Sambungan terputus sebelum jadwal selesai. Coba lagi.");
    } catch (err) {
      if (!batal.current?.signal.aborted) toast.error(err instanceof Error ? err.message : "Jadwal gagal disusun. Coba lagi.");
      setMaju(null);
    }
  };

  if (maju)
    return (
      <section className="mx-auto max-w-xl space-y-5 rounded-lg border bg-card p-6" aria-live="polite">
        <h2 className="text-lg font-semibold">
          {maju.tahap === "MENYUSUN" ? "Mencari tempat untuk semua mapel" : "Merapikan jam kosong dan jeda guru"}
        </h2>
        <Progress value={Math.min(98, (lewat / detik) * 100)} aria-label="Kemajuan penyusunan" />
        <p className="text-sm tabular-nums">
          {maju.jpTerjadwal} dari {maju.jpTotal} JP mendapat tempat. Sisa sekitar {Math.max(0, Math.ceil(detik - lewat))} detik.
        </p>
        <Button
          variant="outline"
          onClick={() => {
            batal.current?.abort();
            setMaju(null);
          }}
        >
          Batalkan penyusunan
        </Button>
      </section>
    );

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <form onSubmit={susun} className="space-y-5 rounded-lg border bg-card p-4 sm:p-5">
        {dasarId && dasar.data && (
          <p className="rounded-md border border-kapur-garis bg-kapur p-3 text-sm text-kapur-teks">
            {terkunci > 0
              ? `${terkunci} jadwal yang dikunci di "${dasar.data.jadwal.nama}" akan dipertahankan.`
              : `Tidak ada jadwal yang dikunci di "${dasar.data.jadwal.nama}", jadi semuanya disusun dari awal.`}
          </p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="nama">Nama jadwal</Label>
          <Input id="nama" value={nama} maxLength={80} required onChange={(e) => setNama(e.target.value)} />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Lama pencarian</legend>
          <div className="space-y-2">
            {LAMA.map((l) => (
              <label
                key={l.detik}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                  detik === l.detik && "border-primary bg-accent",
                )}
              >
                <input type="radio" name="lama" className="size-4 accent-primary" checked={detik === l.detik} onChange={() => setDetik(l.detik)} />
                <span className="text-sm">
                  <span className="font-semibold">{l.label}</span>
                  <span className="block text-muted-foreground">{l.ket}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" size="lg" disabled={!bisa || !nama.trim()}>
          Susun jadwal
        </Button>
        {bisa && error > 0 && (
          <p className="text-sm text-muted-foreground">
            Draf tetap bisa disusun, tetapi belum bisa difinalkan sampai masalah pada pemeriksaan data diperbaiki.
          </p>
        )}
      </form>
      <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5">
        <h2 className="font-semibold">Pemeriksaan data</h2>
        <p className="text-sm text-muted-foreground">
          {k.data.jumlah.kelas} kelas, {k.data.jumlah.guru} guru, {k.data.jumlah.penugasan} penugasan, {k.data.jumlah.jp} JP seminggu
        </p>
        <DaftarTemuan temuan={k.data.temuan} />
      </section>
    </div>
  );
}
