"use client";

import { useState } from "react";
import { toast } from "sonner";
import { pesanError } from "@/components/app/Halaman";
import { Pilih } from "@/components/app/Pilih";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import axios from "@/lib/axios";
import type { Blok, Masalah } from "@/lib/engine";
import { cn } from "@/lib/utils";
import { grupTingkat, urutTingkat } from "./bersama";

type Jenis = "sekolah" | "kelas" | "guru" | "lab";
const PILIHAN: { jenis: Jenis; label: string; ket: string }[] = [
  { jenis: "sekolah", label: "Satu sekolah", ket: "Semua kelas dalam satu tabel, kertas A3" },
  { jenis: "kelas", label: "Per kelas", ket: "Untuk wali kelas dan ketua kelas, kertas A4" },
  { jenis: "guru", label: "Per guru", ket: "Pegangan tiap guru, kertas A4" },
  { jenis: "lab", label: "Per lab", ket: "Untuk ditempel di lab, kertas A4" },
];

export function DialogUnduh({ jadwalId, masalah, bloks, awal, tutup }: { jadwalId: number; masalah: Masalah; bloks: Blok[]; awal: { jenis: Jenis; id: number | null }; tutup: () => void }) {
  const [jenis, setJenis] = useState<Jenis>(awal.jenis);
  const [refId, setRefId] = useState<string | null>(awal.id ? String(awal.id) : null);
  const [proses, setProses] = useState<string | null>(null);
  const pilihan = PILIHAN.filter((p) => p.jenis !== "lab" || bloks.some((b) => b.labId !== null));

  const unduh = async (format: "pdf" | "xlsx") => {
    setProses(format);
    try {
      const r = await axios.get(`/api/jadwal/${jadwalId}/ekspor`, {
        params: { format, jenis, ...(jenis !== "sekolah" && refId ? { refId } : {}) },
        responseType: "blob",
        timeout: 120_000,
      });
      const nama = decodeURIComponent(/filename\*=UTF-8''([^;]+)/.exec(r.headers["content-disposition"] ?? "")?.[1] ?? `jadwal.${format}`);
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = nama;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success(`${nama} diunduh`);
      tutup();
    } catch (e: any) {
      // Pesan error datang sebagai blob karena responseType di atas.
      const isi = await (e?.response?.data as Blob | undefined)?.text?.().catch(() => null);
      let pesan: string | null = null;
      try {
        pesan = isi ? JSON.parse(isi).error : null;
      } catch {}
      toast.error(pesan ?? pesanError({ code: e?.code }));
    } finally {
      setProses(null);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && tutup()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unduh jadwal</DialogTitle>
          <DialogDescription>Nama pejabat yang mengesahkan diambil dari menu Pengaturan.</DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Isi dokumen</legend>
          {pilihan.map((p) => (
            <label
              key={p.jenis}
              className={cn(
                "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm",
                jenis === p.jenis && "border-primary bg-accent",
              )}
            >
              <input
                type="radio"
                name="jenis"
                className="size-4 accent-primary"
                checked={jenis === p.jenis}
                onChange={() => {
                  setJenis(p.jenis);
                  setRefId(null);
                }}
              />
              <span>
                <span className="font-semibold">{p.label}</span>
                <span className="block text-muted-foreground">{p.ket}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {jenis !== "sekolah" && (
          <div className="space-y-1.5">
            <Label htmlFor="ref">Pilih {jenis}</Label>
            <Pilih
              id="ref"
              bolehKosong
              placeholder={`Semua ${jenis}`}
              nilai={refId}
              onUbah={setRefId}
              opsi={
                jenis === "kelas"
                  ? urutTingkat(masalah.kelas).map((x) => ({ value: String(x.id), label: x.nama, grup: grupTingkat(x.tingkat) }))
                  : masalah[jenis].map((x) => ({ value: String(x.id), label: x.nama }))
              }
            />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={!!proses} onClick={() => unduh("xlsx")}>
            {proses === "xlsx" ? "Menyiapkan..." : "Unduh Excel"}
          </Button>
          <Button disabled={!!proses} onClick={() => unduh("pdf")}>
            {proses === "pdf" ? "Menyiapkan..." : "Unduh PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
