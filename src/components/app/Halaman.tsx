"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermission } from "@/hooks/use-permission";

export function Halaman({
  judul,
  keterangan,
  aksi,
  izin,
  children,
}: {
  judul: string;
  keterangan?: React.ReactNode;
  aksi?: React.ReactNode;
  izin: string;
  children: React.ReactNode;
}) {
  const { hasPermission, isLoading } = usePermission();
  if (isLoading) return <Memuat />;
  if (!hasPermission(izin))
    return <Kosong judul="Halaman ini tidak tersedia untuk peran Anda" keterangan="Hubungi admin sekolah bila Anda membutuhkannya." />;
  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{judul}</h1>
          {keterangan && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{keterangan}</p>}
        </div>
        {aksi && <div className="flex shrink-0 flex-wrap gap-2">{aksi}</div>}
      </div>
      {children}
    </div>
  );
}

/** Kerangka abu-abu. Teks bawaan hanya untuk pembaca layar; teks khusus juga ditampilkan karena memberi keterangan tambahan. */
export function Memuat({ teks }: { teks?: string }) {
  return (
    <div role="status" className="min-h-40 space-y-3">
      <span className={teks ? "block text-sm text-muted-foreground" : "sr-only"}>{teks ?? "Memuat data..."}</span>
      <Skeleton aria-hidden className="h-8 w-1/3" />
      <Skeleton aria-hidden className="h-12 w-full" />
      <Skeleton aria-hidden className="h-12 w-full" />
      <Skeleton aria-hidden className="h-12 w-2/3" />
    </div>
  );
}

export function Kosong({ judul, keterangan, aksi }: { judul: string; keterangan?: string; aksi?: React.ReactNode }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-card p-8 text-center">
      <p className="font-semibold">{judul}</p>
      {keterangan && <p className="max-w-md text-sm text-muted-foreground">{keterangan}</p>}
      {aksi && <div className="mt-2">{aksi}</div>}
    </div>
  );
}

export function Gagal({ error, ulangi }: { error: unknown; ulangi: () => void }) {
  return (
    <div role="alert" className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-center">
      <AlertTriangle className="size-6 text-destructive" aria-hidden />
      <p>{pesanError(error)}</p>
      <Button variant="outline" onClick={ulangi}>
        Coba lagi
      </Button>
    </div>
  );
}

export function pesanError(e: unknown): string {
  const x = e as { response?: { data?: { error?: string } }; code?: string };
  return (
    x?.response?.data?.error ??
    (x?.code === "ECONNABORTED" ? "Server terlalu lama menjawab. Coba lagi." : "Tidak bisa terhubung ke server. Periksa jaringan lalu coba lagi.")
  );
}
