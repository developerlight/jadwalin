"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { id as lokal } from "date-fns/locale";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Gagal, Halaman, Kosong, Memuat } from "@/components/app/Halaman";
import { Konfirmasi, type PermintaanKonfirmasi } from "@/components/app/Konfirmasi";
import { Status } from "@/components/app/Status";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";

export default function HalamanJadwal() {
  const kelola = usePermission().hasPermission("jadwal.kelola");
  const qc = useQueryClient();
  const [konfirmasi, setKonfirmasi] = useState<PermintaanKonfirmasi | null>(null);
  const q = useQuery({
    queryKey: ["jadwal", "daftar"],
    queryFn: async () => (await axios.get("/api/jadwal")).data.data as any[],
    staleTime: 0,
  });
  const buat = (
    <Button asChild>
      <Link href="/jadwal/buat">
        <Plus /> Buat jadwal
      </Link>
    </Button>
  );
  const final = q.data?.filter((j) => j.status === "FINAL") ?? [];
  // Draf lebih dulu, lalu arsip. Di dalam tiap kelompok urutan terbaru dipertahankan.
  const lainnya = (q.data?.filter((j) => j.status !== "FINAL") ?? []).sort((a, b) => Number(a.status === "ARSIP") - Number(b.status === "ARSIP"));
  const baris = (j: any) => (
    <li key={j.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <div className="min-w-48 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <Link href={`/jadwal/${j.id}`} className="underline-offset-4 hover:underline">
            {j.nama}
          </Link>
          <Status nilai={j.status} />
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {j.tahunAjaran || "Tahun ajaran belum diisi"}, semester {j.semester}. Diubah{" "}
          {format(new Date(j.updatedAt), "d MMM yyyy HH.mm", { locale: lokal })}
        </p>
        {j.jpBelum > 0 && (
          <p className="mt-1 flex items-center gap-1 text-sm font-medium text-kapur-teks">
            <AlertTriangle className="size-4 shrink-0" aria-hidden /> {j.jpBelum} JP belum terjadwal
          </p>
        )}
      </div>
      <Button asChild variant="outline">
        <Link href={`/jadwal/${j.id}`}>Buka<span className="sr-only"> {j.nama}</span></Link>
      </Button>
      {kelola && j.status !== "FINAL" && (
        <Button
          variant="ghost"
          size="icon"
          data-ikon
          aria-label={`Hapus ${j.nama}`}
          onClick={() =>
            setKonfirmasi({
              judul: `Hapus ${j.nama}?`,
              isi: "Seluruh susunan dan riwayat perubahannya ikut terhapus dan tidak bisa dikembalikan.",
              tombol: "Hapus jadwal",
              merusak: true,
              jalankan: async () => {
                await axios.delete(`/api/jadwal/${j.id}`);
                toast.success(`${j.nama} dihapus`);
                qc.invalidateQueries({ queryKey: ["jadwal"] });
              },
            })
          }
        >
          <Trash2 className="text-destructive" />
        </Button>
      )}
    </li>
  );
  return (
    <Halaman
      izin="jadwal"
      judul="Jadwal"
      keterangan={kelola ? "Anda boleh membuat beberapa draf untuk dibandingkan. Hanya satu jadwal final yang berlaku." : "Jadwal yang sudah disahkan sekolah."}
      aksi={kelola && buat}
    >
      {q.isPending ? (
        <Memuat />
      ) : q.isError ? (
        <Gagal error={q.error} ulangi={q.refetch} />
      ) : q.data.length === 0 ? (
        <Kosong
          judul="Belum ada jadwal"
          keterangan={kelola ? "Jadwal disusun otomatis dari penugasan guru." : "Jadwal akan muncul setelah bagian kurikulum mengesahkannya."}
          aksi={kelola && buat}
        />
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-base font-semibold">Jadwal yang berlaku</h2>
            {final.length > 0 ? (
              <ul className="divide-y rounded-lg border bg-card">{final.map(baris)}</ul>
            ) : (
              <p className="rounded-lg border border-dashed bg-card p-4 text-sm text-muted-foreground">
                Belum ada jadwal final. Buka salah satu draf, lalu finalkan.
              </p>
            )}
          </section>
          {lainnya.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-base font-semibold">Draf dan arsip</h2>
              <ul className="divide-y rounded-lg border bg-card">{lainnya.map(baris)}</ul>
            </section>
          )}
        </>
      )}
      <Konfirmasi minta={konfirmasi} tutup={() => setKonfirmasi(null)} />
    </Halaman>
  );
}
