"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Gagal, Halaman, Memuat, pesanError } from "@/components/app/Halaman";
import { JagaPerubahan } from "@/components/app/JagaPerubahan";
import { Pilih } from "@/components/app/Pilih";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";
import { skemaPengaturan } from "@/lib/validations/master";

export default function HalamanPengaturan() {
  const q = useQuery({ queryKey: ["pengaturan"], queryFn: async () => (await axios.get("/api/pengaturan")).data.data });
  const guru = useQuery({
    queryKey: ["opsi", "guru"],
    queryFn: async () => (await axios.get("/api/master/guru", { params: { semua: 1 } })).data.data as any[],
  });
  return (
    <Halaman izin="pengaturan" judul="Pengaturan" keterangan="Identitas sekolah, pejabat yang tercantum di PDF dan Excel, serta aturan penyusunan jadwal.">
      {q.isPending ? <Memuat /> : q.isError ? <Gagal error={q.error} ulangi={q.refetch} /> : <Isian awal={q.data} guru={guru} />}
    </Halaman>
  );
}

function Isian({ awal, guru }: { awal: any; guru: UseQueryResult<any[]> }) {
  const qc = useQueryClient();
  const kelola = usePermission().hasPermission("data.kelola");
  const form = useForm<any>({ resolver: zodResolver(skemaPengaturan) as any, defaultValues: awal });

  const { isDirty, isSubmitting } = form.formState;
  const adaSalah = Object.keys(form.formState.errors).length > 0;

  const simpan = async (d: any) => {
    try {
      const { data } = await axios.put("/api/pengaturan", d);
      form.reset(data.data);
      qc.setQueryData(["pengaturan"], data.data);
      qc.invalidateQueries({ queryKey: ["kesiapan"] });
      qc.invalidateQueries({ queryKey: ["jadwal"] });
      toast.success("Pengaturan disimpan");
    } catch (e) {
      toast.error(pesanError(e));
    }
  };

  const teks = (nama: string, label: string, placeholder?: string, lebar = "") => (
    <FormField
      control={form.control}
      name={nama}
      render={({ field }) => (
        <FormItem className={`content-start ${lebar}`}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...field} placeholder={placeholder} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const saklar = (nama: string, label: string, bantuan: string) => (
    <FormField
      control={form.control}
      name={nama}
      render={({ field }) => (
        <FormItem className="flex items-center justify-between gap-4 py-2">
          <div className="min-w-0 space-y-1">
            <FormLabel>{label}</FormLabel>
            <FormDescription>{bantuan}</FormDescription>
          </div>
          <FormControl>
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </FormControl>
        </FormItem>
      )}
    />
  );

  const kartu = "space-y-4 rounded-lg border bg-card p-4 sm:p-5";

  return (
    <Form {...form}>
      <JagaPerubahan aktif={isDirty} />
      <form onSubmit={form.handleSubmit(simpan)} noValidate className="max-w-3xl space-y-5">
        <fieldset disabled={!kelola || isSubmitting} className="min-w-0 space-y-5 [&_button]:scroll-mb-28 [&_input]:scroll-mb-28">
          <section aria-labelledby="judul-sekolah" className={kartu}>
            <div>
              <h2 id="judul-sekolah" className="font-semibold">
                Identitas sekolah
              </h2>
              <p className="text-sm text-muted-foreground">Tercantum di kepala PDF dan Excel.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {teks("namaSekolah", "Nama sekolah", undefined, "sm:col-span-2")}
              {teks("alamat", "Alamat", undefined, "sm:col-span-2")}
              {teks("kota", "Kota", "Dipakai di tempat dan tanggal dokumen")}
              {teks("tahunAjaran", "Tahun ajaran", "2026/2027")}
              <FormField
                control={form.control}
                name="semester"
                render={({ field }) => (
                  <FormItem className="content-start">
                    <FormLabel>Semester</FormLabel>
                    <FormControl>
                      <Pilih
                        placeholder="Pilih semester"
                        opsi={["Ganjil", "Genap"].map((x) => ({ value: x, label: x }))}
                        nilai={field.value}
                        onUbah={(v) => v && field.onChange(v)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>

          <section aria-labelledby="judul-ttd" className={kartu}>
            <div>
              <h2 id="judul-ttd" className="font-semibold">
                Penanda tangan
              </h2>
              <p className="text-sm text-muted-foreground">Pejabat yang tercantum di bagian bawah PDF dan Excel. Kosongkan nama bila tidak ingin ditampilkan.</p>
            </div>
            {guru.isPending ? (
              <p role="status" className="text-sm text-muted-foreground">
                Memuat data guru...
              </p>
            ) : guru.isError ? (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
                <p className="text-destructive">Data guru gagal dimuat. Nama dan NIP tetap bisa diketik.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => guru.refetch()}>
                  Coba lagi
                </Button>
              </div>
            ) : guru.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada data guru, jadi nama dan NIP diketik langsung.</p>
            ) : null}
            {([1, 2] as const).map((n) => (
              <div key={n} role="group" aria-label={`Penanda tangan ${n}`} className="grid gap-4 border-t pt-4 sm:grid-cols-3">
                <h3 className="text-sm font-semibold sm:col-span-3">Penanda tangan {n}</h3>
                {!!guru.data?.length && (
                  <div className="min-w-0 sm:col-span-3">
                    <Pilih
                      aria-label={`Ambil pejabat ${n} dari data guru`}
                      placeholder="Ambil nama dan NIP dari data guru"
                      opsi={guru.data.map((g) => ({ value: String(g.id), label: g.nama, sub: g.nip ? `NIP ${g.nip}` : g.kode }))}
                      nilai={null}
                      onUbah={(v) => {
                        const g = guru.data.find((x) => String(x.id) === v);
                        if (!g) return;
                        form.setValue(`ttd${n}Nama`, g.nama, { shouldDirty: true });
                        form.setValue(`ttd${n}Nip`, g.nip, { shouldDirty: true });
                      }}
                    />
                  </div>
                )}
                {teks(`ttd${n}Jabatan`, `Jabatan ${n}`)}
                {teks(`ttd${n}Nama`, `Nama ${n}`)}
                {teks(`ttd${n}Nip`, `NIP ${n}`)}
              </div>
            ))}
          </section>

          <section aria-labelledby="judul-aturan" className={kartu}>
            <div>
              <h2 id="judul-aturan" className="font-semibold">
                Aturan penyusunan
              </h2>
              <p className="text-sm text-muted-foreground">Dipakai saat jadwal disusun dan diperiksa.</p>
            </div>
            <div className="divide-y">
              {saklar("bolehLewatIstirahat", "Pertemuan boleh melewati istirahat", "Contoh: JP 3 sampai 6 dengan istirahat setelah JP 4. Tetap dihindari bila ada pilihan lain.")}
              {saklar("mapelBedaHari", "Mapel yang sama di hari berbeda", "Pertemuan kedua dari mapel yang sama diusahakan tidak jatuh di hari yang sama.")}
            </div>
          </section>
        </fieldset>

        {kelola && (
          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
            <p className="text-sm" role="status">
              {adaSalah
                ? "Belum bisa disimpan. Periksa isian yang diberi pesan merah."
                : isDirty
                  ? "Ada perubahan yang belum disimpan"
                  : "Semua perubahan tersimpan"}
            </p>
            <Button type="submit" disabled={isSubmitting || !isDirty}>
              {isSubmitting ? "Menyimpan..." : "Simpan pengaturan"}
            </Button>
          </div>
        )}
      </form>
    </Form>
  );
}
