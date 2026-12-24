"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { pesanError } from "./Halaman";

export interface PermintaanKonfirmasi {
  judul: string;
  isi: string;
  tombol: string;
  merusak?: boolean;
  jalankan: () => Promise<unknown>;
}

export function Konfirmasi({ minta, tutup }: { minta: PermintaanKonfirmasi | null; tutup: () => void }) {
  const [proses, setProses] = useState(false);
  const jalankan = async () => {
    setProses(true);
    try {
      await minta!.jalankan();
      tutup();
    } catch (e) {
      toast.error(pesanError(e));
    } finally {
      setProses(false);
    }
  };
  return (
    <AlertDialog open={!!minta} onOpenChange={(o) => !o && !proses && tutup()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{minta?.judul}</AlertDialogTitle>
          <AlertDialogDescription>{minta?.isi}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={proses}>Batal</AlertDialogCancel>
          <Button
            onClick={jalankan}
            disabled={proses}
            className={minta?.merusak ? "bg-destructive text-white hover:bg-destructive/90 dark:text-black" : undefined}
          >
            {proses ? "Memproses..." : minta?.tombol}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
