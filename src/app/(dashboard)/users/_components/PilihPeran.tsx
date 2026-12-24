"use client";

import { useQuery } from "@tanstack/react-query";
import { Pilih } from "@/components/app/Pilih";
import { Button } from "@/components/ui/button";
import type { Role } from "@/generated/prisma/client";
import axios from "@/lib/axios";

interface Props {
  nilai: number;
  onUbah: (id: number) => void;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

export function PilihPeran({ nilai, onUbah, ...aria }: Props) {
  const q = useQuery({
    queryKey: ["roles"],
    queryFn: async () => (await axios.get<{ data: Role[] }>("/api/roles")).data.data,
    staleTime: 5 * 60 * 1000,
  });
  return (
    <div className="min-w-0 space-y-2">
      <Pilih
        {...aria}
        nilai={nilai ? String(nilai) : null}
        onUbah={(v) => onUbah(v ? Number(v) : 0)}
        opsi={(q.data ?? []).map((r) => ({ value: String(r.id), label: r.name, sub: r.description || undefined }))}
        placeholder={q.isPending ? "Memuat peran..." : q.data?.length === 0 ? "Belum ada peran" : "Pilih peran"}
      />
      {q.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          <p className="text-destructive">Daftar peran gagal dimuat.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => q.refetch()}>
            Coba lagi
          </Button>
        </div>
      )}
    </div>
  );
}
