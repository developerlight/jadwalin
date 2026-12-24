"use client";

import { toast } from "sonner";
import { Konfirmasi } from "@/components/app/Konfirmasi";
import type { User } from "@/generated/prisma/client";
import axios from "@/lib/axios";

interface DeleteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSuccess?: () => void;
}

export function DeleteUserDialog({ open, onOpenChange, user, onSuccess }: DeleteUserDialogProps) {
  return (
    <Konfirmasi
      minta={
        open && user
          ? {
              judul: `Hapus ${user.username}?`,
              isi: "Akun ini dinonaktifkan, hilang dari daftar, dan tidak bisa dipakai untuk masuk lagi.",
              tombol: "Hapus pengguna",
              merusak: true,
              jalankan: async () => {
                await axios.delete(`/api/users/${user.id}`);
                toast.success(`${user.username} dihapus`);
                onSuccess?.();
              },
            }
          : null
      }
      tutup={() => onOpenChange(false)}
    />
  );
}
