import { format } from "date-fns";
import { id as lokal } from "date-fns/locale";
import * as z from "zod";
import { ApiError, api, idDari } from "@/lib/api-handler";
import { ambilJadwal, ambilPengaturan } from "@/lib/data";
import { buatExcel } from "@/lib/ekspor/excel";
import { JENIS_EKSPOR, susunLembar, type Dokumen } from "@/lib/ekspor/lembar";
import { buatPdf } from "@/lib/ekspor/pdf";
import { hasPermission } from "@/lib/permissions";

const skema = z.object({
  format: z.enum(["pdf", "xlsx"]),
  jenis: z.enum(JENIS_EKSPOR),
  refId: z.coerce.number().int().positive().optional(),
});

export const GET = api("jadwal", async ({ req, params, user }) => {
  const q = skema.parse(Object.fromEntries(req.nextUrl.searchParams));
  const kelola = await hasPermission(user.id, "jadwal.kelola");
  const [isi, atur] = await Promise.all([ambilJadwal(idDari(params.id), !kelola), ambilPengaturan()]);
  if (!isi) throw new ApiError(404, "Jadwal tidak ditemukan");
  const lembar = susunLembar(isi.masalah, isi.bloks, q.jenis, q.refId);
  if (lembar.length === 0) throw new ApiError(400, "Tidak ada jadwal untuk diunduh");
  const { jadwal } = isi;
  const dok: Dokumen = {
    sekolah: atur.namaSekolah || "[Nama sekolah belum diisi]",
    alamat: atur.alamat,
    kota: atur.kota,
    tanggal: format(jadwal.finalAt ?? new Date(), "d MMMM yyyy", { locale: lokal }),
    subjudul: `Tahun Ajaran ${jadwal.tahunAjaran || "-"} Semester ${jadwal.semester}`,
    draf: jadwal.status === "DRAFT",
    pengesah: [
      { jabatan: atur.ttd1Jabatan, nama: atur.ttd1Nama, nip: atur.ttd1Nip },
      { jabatan: atur.ttd2Jabatan, nama: atur.ttd2Nama, nip: atur.ttd2Nip },
    ],
    lembar,
  };
  const nama = `Jadwal ${q.jenis === "sekolah" || !q.refId ? q.jenis : lembar[0].nama} ${jadwal.tahunAjaran} ${jadwal.semester}`
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
  return new Response(q.format === "pdf" ? buatPdf(dok) : await buatExcel(dok), {
    headers: {
      "Content-Type":
        q.format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nama.normalize("NFKD").replace(/[^\x20-\x7e]/g, "")}.${q.format}"; filename*=UTF-8''${encodeURIComponent(nama)}.${q.format}`,
      "Cache-Control": "no-store",
    },
  });
});
