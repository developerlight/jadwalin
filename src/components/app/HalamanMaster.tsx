"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Halaman, pesanError } from "@/components/app/Halaman";
import { Konfirmasi, type PermintaanKonfirmasi } from "@/components/app/Konfirmasi";
import { Pilih, PilihBanyak, type Opsi } from "@/components/app/Pilih";
import { DataTable, type DataTableRef, type Saringan } from "@/components/scm-ui/Datatable/Datatable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TableCell, TableRow } from "@/components/ui/table";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";
import { skemaMaster, type JenisMaster } from "@/lib/validations/master";

export interface Bidang {
  nama: string;
  label: string;
  tipe: "teks" | "angka" | "saklar" | "pilih" | "pilihId" | "banyakId";
  bantuan?: string;
  opsi?: Opsi[];
  opsional?: boolean;
  placeholder?: string;
  setengah?: boolean;
  tampil?: (nilai: any) => boolean;
}

interface Props {
  jenis: JenisMaster;
  judul: string;
  keterangan: string;
  benda: string;
  bidang: Bidang[];
  awal: Record<string, unknown>;
  kolom: { key: string; label: string; urut?: boolean; isi: (r: any) => React.ReactNode }[];
  saringan?: Saringan[];
  aksiBaris?: (r: any) => React.ReactNode;
  children?: React.ReactNode;
}

/** Halaman data master: tabel, form tambah dan ubah, serta hapus. */
export function HalamanMaster(p: Props) {
  const tabel = useRef<DataTableRef>(null);
  const qc = useQueryClient();
  const { hasPermission } = usePermission();
  const kelola = hasPermission("data.kelola");
  const [form, setForm] = useState<{ data: any | null } | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<PermintaanKonfirmasi | null>(null);

  const segarkan = () => {
    tabel.current?.invalidate();
    qc.invalidateQueries({ queryKey: ["opsi"] });
    qc.invalidateQueries({ queryKey: ["kesiapan"] });
    qc.invalidateQueries({ queryKey: ["penugasan"] });
    qc.invalidateQueries({ queryKey: ["jadwal"] });
  };
  const nama = (r: any) => r.nama as string;

  return (
    <Halaman
      izin={p.jenis}
      judul={p.judul}
      keterangan={p.keterangan}
      aksi={
        kelola && (
          <Button onClick={() => setForm({ data: null })}>
            <Plus /> Tambah {p.benda}
          </Button>
        )
      }
    >
      <div className="rounded-lg border bg-card p-4">
        <DataTable<any>
          ref={tabel}
          queryKey={`master-${p.jenis}`}
          defaultSortBy="nama"
          defaultSortOrder="asc"
          searchPlaceholder={`Cari ${p.benda}`}
          saringan={p.saringan}
          fetchAction={async ({ pageSize, saring, ...q }) =>
            (await axios.get(`/api/master/${p.jenis}`, { params: { ...q, ...saring, limit: pageSize } })).data
          }
          columns={[
            ...p.kolom.map((k) => ({ key: k.key, label: k.label, sortable: k.urut })),
            ...(kelola ? [{ key: "aksi", label: "Aksi", className: "w-px" }] : []),
          ]}
          rows={(rows) =>
            rows.map((r) => (
              <TableRow key={r.id}>
                {p.kolom.map((k, i) => (
                  <TableCell key={k.key} className={i === 0 ? "min-w-44 font-semibold break-words whitespace-normal" : undefined}>
                    {k.isi(r)}
                  </TableCell>
                ))}
                {kelola && (
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {p.aksiBaris?.(r)}
                      <Button variant="ghost" size="icon" data-ikon onClick={() => setForm({ data: r })} aria-label={`Ubah ${nama(r)}`}>
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        data-ikon
                        aria-label={`Hapus ${nama(r)}`}
                        onClick={() =>
                          setKonfirmasi({
                            judul: `Hapus ${nama(r)}?`,
                            isi: "Data yang masih dipakai di penugasan atau jadwal tidak akan terhapus.",
                            tombol: `Hapus ${p.benda}`,
                            merusak: true,
                            jalankan: async () => {
                              await axios.delete(`/api/master/${p.jenis}/${r.id}`);
                              toast.success(`${nama(r)} dihapus`);
                              segarkan();
                            },
                          })
                        }
                      >
                        <Trash2 className="text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          }
        />
      </div>
      {p.children}
      {form && <FormMaster {...p} data={form.data} tutup={() => setForm(null)} selesai={segarkan} />}
      <Konfirmasi minta={konfirmasi} tutup={() => setKonfirmasi(null)} />
    </Halaman>
  );
}

function FormMaster({ jenis, benda, bidang, awal, data, tutup, selesai }: Props & { data: any | null; tutup: () => void; selesai: () => void }) {
  const form = useForm<any>({
    resolver: zodResolver(skemaMaster[jenis] as any),
    defaultValues: data ? Object.fromEntries(Object.keys(awal).map((k) => [k, data[k] ?? awal[k]])) : awal,
  });
  const nilai = form.watch();

  const kirim = async (isi: any, lagi: boolean) => {
    try {
      if (data) await axios.put(`/api/master/${jenis}/${data.id}`, isi);
      else await axios.post(`/api/master/${jenis}`, isi);
      toast.success(`${isi.nama} disimpan`);
      selesai();
      if (lagi) {
        form.reset(awal);
        form.setFocus(bidang[0].nama);
      } else tutup();
    } catch (e) {
      toast.error(pesanError(e));
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && tutup()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{data ? `Ubah ${benda}` : `Tambah ${benda}`}</DialogTitle>
          <DialogDescription className="break-words">
            {/* Nama panjang bisa terpotong di kotak isian, jadi ditulis utuh di sini. */}
            {data && `Sedang mengubah ${data.nama}. `}Isian bertanda opsional boleh dikosongkan.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((d) => kirim(d, false))} noValidate className="grid grid-cols-2 gap-4">
            {bidang
              .filter((b) => !b.tampil || b.tampil(nilai))
              .map((b) => (
                <FormField
                  key={b.nama}
                  control={form.control}
                  name={b.nama}
                  render={({ field }) =>
                    b.tipe === "saklar" ? (
                      <FormItem className="col-span-2 flex items-center justify-between gap-4 rounded-md border p-3">
                        <div>
                          <FormLabel>{b.label}</FormLabel>
                          {b.bantuan && <FormDescription>{b.bantuan}</FormDescription>}
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    ) : (
                      <FormItem className={b.setengah ? "col-span-2 content-start sm:col-span-1" : "col-span-2"}>
                        <FormLabel>
                          {b.label}
                          {b.opsional && <span className="font-normal text-muted-foreground">(opsional)</span>}
                        </FormLabel>
                        <FormControl>
                          {b.tipe === "teks" ? (
                            <Input {...field} placeholder={b.placeholder} autoComplete="off" />
                          ) : b.tipe === "angka" ? (
                            <Input
                              {...field}
                              type="number"
                              inputMode="numeric"
                              placeholder={b.placeholder}
                              value={field.value ?? ""}
                              onChange={(e) => field.onChange(e.target.value === "" ? (b.opsional ? null : undefined) : Number(e.target.value))}
                            />
                          ) : b.tipe === "banyakId" ? (
                            <PilihBanyak
                              opsi={b.opsi ?? []}
                              placeholder={b.placeholder ?? "Pilih"}
                              nilai={(field.value as number[]).map(String)}
                              onUbah={(v) => field.onChange(v.map(Number))}
                            />
                          ) : (
                            <Pilih
                              opsi={b.opsi ?? []}
                              placeholder={b.placeholder ?? "Pilih"}
                              bolehKosong={b.opsional}
                              nilai={field.value ? String(field.value) : null}
                              onUbah={(v) => field.onChange(v === null ? null : b.tipe === "pilihId" ? Number(v) : v)}
                            />
                          )}
                        </FormControl>
                        {b.bantuan && <FormDescription>{b.bantuan}</FormDescription>}
                        <FormMessage />
                      </FormItem>
                    )
                  }
                />
              ))}
            <DialogFooter className="col-span-2">
              {!data && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={form.formState.isSubmitting}
                  onClick={form.handleSubmit((d) => kirim(d, true))}
                >
                  Simpan dan tambah lagi
                </Button>
              )}
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Menyimpan..." : `Simpan ${benda}`}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
