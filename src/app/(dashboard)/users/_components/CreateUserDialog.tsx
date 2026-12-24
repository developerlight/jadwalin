"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { pesanError } from "@/components/app/Halaman";
import { Konfirmasi } from "@/components/app/Konfirmasi";
import axios from "@/lib/axios";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { InputPassword } from "./InputPassword";
import { PilihPeran } from "./PilihPeran";
import {
  createUserSchema,
  type CreateUserInput,
} from "../_validations/createUserSchema";

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface DeletedUser {
  id: string;
  username: string;
  email: string | null;
  name: string | null;
  deletedAt: string;
}

export function CreateUserDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateUserDialogProps) {
  const [deletedUserToRestore, setDeletedUserToRestore] =
    useState<DeletedUser | null>(null);

  const form = useForm({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: "",
      email: "",
      name: "",
      password: "",
      confirmPassword: "",
      status: true,
      roleId: 0,
    },
  });

  const onSubmit = async (data: CreateUserInput) => {
    try {
      const response = await axios.post("/api/users", data);

      // Handle success
      if (response.data.restored) {
        toast.success(`${data.username} dipulihkan`);
      } else {
        toast.success(`${data.username} disimpan`);
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      const responseData = error.response?.data;

      // Handle restore confirmation flow
      if (responseData?.canRestore && responseData?.deletedUser) {
        setDeletedUserToRestore(responseData.deletedUser);
        return;
      }

      // Handle generic errors
      toast.error(pesanError(error));
    }
  };

  const pulihkan = async () => {
    const isi = form.getValues();
    await axios.post("/api/users?restore=true", { ...isi, status: isi.status ?? true });
    toast.success(`${isi.username} dipulihkan`);
    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !form.formState.isSubmitting && onOpenChange(o)}>
        <DialogContent className="max-h-[92dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tambah pengguna</DialogTitle>
            <DialogDescription>
              Buat akun agar seseorang bisa masuk ke Jadwalin.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="username"
                        {...field}
                        onChange={(e) =>
                          field.onChange(e.target.value.toLowerCase())
                        }
                      />
                    </FormControl>
                    <FormDescription>
                      Hanya huruf kecil, angka, tanda hubung (-), dan garis bawah (_)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nama lengkap</FormLabel>
                    <FormControl>
                      <Input placeholder="Nama lengkap" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="nama@sekolah.sch.id"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="roleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Peran</FormLabel>
                    <FormControl>
                      <PilihPeran nilai={field.value} onUbah={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <InputPassword
                        placeholder="Minimal 6 karakter"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ulangi password</FormLabel>
                    <FormControl>
                      <InputPassword
                        placeholder="Ketik ulang password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4 rounded-md border p-3">
                    <div className="min-w-0 space-y-1">
                      <FormLabel>Akun aktif</FormLabel>
                      <FormDescription>
                        Akun yang tidak aktif tidak bisa dipakai untuk masuk.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Menyimpan..." : "Simpan pengguna"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Konfirmasi
        minta={
          deletedUserToRestore
            ? {
                judul: `Pulihkan ${deletedUserToRestore.username}?`,
                isi: `Akun ini pernah dihapus pada ${format(deletedUserToRestore.deletedAt, "d MMMM yyyy", { locale: id })} (nama: ${deletedUserToRestore.name || "-"}, email: ${deletedUserToRestore.email || "-"}). Akun dipulihkan dengan data yang baru Anda isi.`,
                tombol: "Pulihkan pengguna",
                jalankan: pulihkan,
              }
            : null
        }
        tutup={() => setDeletedUserToRestore(null)}
      />
    </>
  );
}
