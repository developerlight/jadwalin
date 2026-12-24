"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { Gagal, Halaman, Kosong, Memuat } from "@/components/app/Halaman";
import { DaftarTemuan, useKesiapan, type DataKesiapan } from "@/components/app/Kesiapan";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";
import { cekTarget, type Masalah } from "@/lib/engine";
import { cn } from "@/lib/utils";

export default function Beranda() {
  const { hasPermission } = usePermission();
  const kelola = hasPermission("jadwal.kelola");
  return (
    <Halaman izin="dashboard" judul="Beranda">
      {kelola ? <BerandaKurikulum /> : <BerandaGuru />}
    </Halaman>
  );
}

const useJadwal = () =>
  useQuery({ queryKey: ["jadwal", "daftar"], queryFn: async () => (await axios.get("/api/jadwal")).data.data as any[] });

function BerandaGuru() {
  const q = useJadwal();
  if (q.isPending) return <Memuat />;
  if (q.isError) return <Gagal error={q.error} ulangi={q.refetch} />;
  const final = q.data[0];
  if (!final) return <Kosong judul="Jadwal belum terbit" keterangan="Jadwal akan muncul di sini setelah bagian kurikulum mengesahkannya." />;
  return <JadwalBerlaku jadwal={final} />;
}

function JadwalBerlaku({ jadwal }: { jadwal: any }) {
  return (
    <section className="rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="text-sm font-semibold text-muted-foreground">Jadwal yang berlaku</h2>
      <p className="mt-1 text-lg font-semibold break-words">{jadwal.nama}</p>
      <p className="text-sm text-muted-foreground">
        Tahun ajaran {jadwal.tahunAjaran}, semester {jadwal.semester}
      </p>
      <Button asChild className="mt-4">
        <Link href={`/jadwal/${jadwal.id}`}>Lihat dan unduh jadwal</Link>
      </Button>
    </section>
  );
}

function langkah(j: DataKesiapan["jumlah"], jadwal: any[]) {
  return [
    { judul: "Atur jam sekolah", isi: `${j.hari} hari aktif`, href: "/jam-sekolah", tombol: "Atur jam sekolah", selesai: j.hari > 0 },
    { judul: "Isi jurusan dan kelas", isi: `${j.jurusan} jurusan, ${j.kelas} kelas`, href: j.jurusan ? "/kelas" : "/jurusan", tombol: j.jurusan ? "Isi kelas" : "Isi jurusan", selesai: j.kelas > 0 },
    { judul: "Isi guru dan jatah JP", isi: `${j.guru} guru`, href: "/guru", tombol: "Isi guru", selesai: j.guru > 0 },
    { judul: "Isi mata pelajaran dan lab", isi: `${j.mapel} mapel, ${j.lab} lab`, href: "/mapel", tombol: "Isi mapel", selesai: j.mapel > 0 },
    { judul: "Tentukan penugasan guru", isi: `${j.penugasan} penugasan, ${j.jp} JP seminggu`, href: "/penugasan", tombol: "Isi penugasan", selesai: j.penugasan > 0 },
    { judul: "Buat jadwal", isi: `${jadwal.length} jadwal tersimpan`, href: "/jadwal/buat", tombol: "Buat jadwal", selesai: jadwal.length > 0 },
    {
      judul: "Tinjau dan finalkan",
      isi: jadwal.some((x) => x.status === "FINAL") ? "Jadwal final sudah terbit" : "Belum ada jadwal final",
      href: jadwal[0] ? `/jadwal/${jadwal[0].id}` : "/jadwal",
      tombol: "Tinjau jadwal",
      selesai: jadwal.some((x) => x.status === "FINAL"),
    },
  ];
}

function BerandaKurikulum() {
  const k = useKesiapan();
  const q = useJadwal();
  const p = useQuery({
    queryKey: ["penugasan"],
    queryFn: async () => (await axios.get("/api/penugasan")).data as Pick<Masalah, "guru" | "tugas">,
  });
  if (k.isPending || q.isPending || p.isPending) return <Memuat />;
  if (k.isError) return <Gagal error={k.error} ulangi={k.refetch} />;
  if (q.isError) return <Gagal error={q.error} ulangi={q.refetch} />;
  const daftar = langkah(k.data.jumlah, q.data);
  const berikut = daftar.findIndex((l) => !l.selesai);
  const final = q.data.find((x) => x.status === "FINAL");
  const adaPenugasan = k.data.jumlah.penugasan > 0;
  const beban = adaPenugasan && p.data ? cekTarget(p.data as Masalah) : [];
  // Guru yang sudah tampil di bagian beban tidak diulang di pemeriksaan data.
  const diBeban = new Set(beban.map(({ guru }) => guru.id));
  const temuan = k.data.temuan.filter((t) => t.bebanGuruId === undefined || !diBeban.has(t.bebanGuruId));

  const tujuhLangkah = (
    <ol>
      {daftar.map((l, i) => (
        <li key={l.judul} className={cn("flex items-center gap-3 border-b p-4 last:border-0 sm:gap-4", i === berikut && "bg-accent")}>
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md border text-sm font-semibold",
              l.selesai && "border-primary text-primary",
            )}
          >
            {l.selesai ? <Check className="size-4" aria-label="Selesai" /> : i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{l.judul}</p>
            <p className="text-sm text-muted-foreground">{l.isi}</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href={l.href}>
              Buka<span className="sr-only"> {l.judul}</span>
            </Link>
          </Button>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="max-w-4xl space-y-5">
      {final ? (
        <JadwalBerlaku jadwal={final} />
      ) : (
        <section className="rounded-lg border bg-card p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-muted-foreground">Belum ada jadwal yang berlaku</h2>
          <p className="mt-1 text-lg font-semibold">Langkah berikutnya: {daftar[berikut].judul.toLowerCase()}</p>
          <p className="text-sm text-muted-foreground">{daftar[berikut].isi}</p>
          <Button asChild className="mt-4">
            <Link href={daftar[berikut].href}>{daftar[berikut].tombol}</Link>
          </Button>
        </section>
      )}

      {adaPenugasan && (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          {temuan.length > 0 && <h2 className="font-semibold">Pemeriksaan data</h2>}
          {temuan.length === 0 && beban.length > 0 ? (
            <p className="text-sm font-medium">Tidak ada masalah data lain di luar beban guru di bawah ini.</p>
          ) : (
            <DaftarTemuan temuan={temuan} />
          )}
        </section>
      )}

      {beban.length > 0 && (
        <section className="rounded-lg border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <div>
              <h2 className="font-semibold">Beban guru belum sesuai target</h2>
              <p className="text-sm text-muted-foreground">{beban.length} guru. Jadwal belum bisa difinalkan.</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/penugasan">Atur penugasan</Link>
            </Button>
          </div>
          <ul className="max-h-80 divide-y overflow-y-auto" tabIndex={0} aria-label="Daftar guru yang bebannya belum sesuai">
            {beban.map(({ guru, jp, selisih }) => (
              <li key={guru.id} className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-2 text-sm">
                <span className="min-w-0 font-medium break-words">{guru.nama}</span>
                <span className="tabular-nums">
                  {jp} dari {guru.targetJp} JP, {selisih < 0 ? "kurang" : "lebih"} {Math.abs(selisih)} JP
                  {jp > guru.maxJp && `, melewati batas ${guru.maxJp} JP`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {berikut === -1 ? (
        <details className="group rounded-lg border bg-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 p-4 font-semibold [&::-webkit-details-marker]:hidden">
            Semua {daftar.length} langkah selesai
            <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden />
          </summary>
          <div className="border-t">{tujuhLangkah}</div>
        </details>
      ) : (
        <section className="rounded-lg border bg-card">
          <h2 className="border-b p-4 font-semibold">Tujuh langkah menyusun jadwal</h2>
          {tujuhLangkah}
        </section>
      )}
    </div>
  );
}
