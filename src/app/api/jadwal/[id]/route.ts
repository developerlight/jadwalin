import * as z from "zod";
import { ApiError, api, idDari } from "@/lib/api-handler";
import { ambilHari, ambilJadwal } from "@/lib/data";
import { Konteks, Papan, alasanBelum, cekBentrok, cekSelisih, cekTarget } from "@/lib/engine";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const GET = api("jadwal", async ({ params, user }) => {
  const kelola = await hasPermission(user.id, "jadwal.kelola");
  const isi = await ambilJadwal(idDari(params.id), !kelola);
  if (!isi) throw new ApiError(404, "Jadwal tidak ditemukan");
  const { jadwal, bloks, masalah } = isi;
  const { blok: _blok, waktu: _waktu, ...info } = jadwal;
  const draf = jadwal.status === "DRAFT";
  const ctx = new Konteks(masalah);
  const papan = new Papan(ctx, bloks);
  const riwayat = kelola
    ? await prisma.riwayatJadwal.findMany({
        where: { jadwalId: jadwal.id },
        select: { id: true, deskripsi: true, oleh: true, createdAt: true },
        orderBy: { id: "desc" },
        take: 20,
      })
    : [];
  return {
    jadwal: info,
    masalah,
    bloks,
    ringkasan: papan.ringkasan(),
    bentrok: draf ? cekBentrok(masalah, bloks) : [],
    selisih: draf ? cekSelisih(masalah, bloks) : [],
    target: draf ? cekTarget(masalah).map((x) => `${x.guru.nama}: ${x.jp} dari ${x.guru.targetJp} JP, ${x.selisih < 0 ? "kurang" : "lebih"} ${Math.abs(x.selisih)} JP`) : [],
    belum: bloks.filter((b) => b.hari === null).map((b) => ({ blokId: b.id, ...alasanBelum(ctx, papan, b) })),
    riwayat,
  };
});

const skema = z.object({
  nama: z.string().trim().min(1, "Nama jadwal harus diisi").max(80).optional(),
  status: z.enum(["DRAFT", "FINAL"]).optional(),
  versi: z.number().int().optional(),
});

export const PATCH = api("jadwal.kelola", async ({ req, params }) => {
  const id = idDari(params.id);
  const { nama, status, versi } = skema.parse(await req.json());
  if (nama) await prisma.jadwal.update({ where: { id }, data: { nama } });
  if (status === "DRAFT") await prisma.jadwal.update({ where: { id }, data: { status, finalAt: null } });
  if (status === "FINAL") {
    const isi = await ambilJadwal(id);
    if (!isi) throw new ApiError(404, "Jadwal tidak ditemukan");
    if (isi.jadwal.status === "FINAL") return;
    const belum = isi.bloks.filter((b) => b.hari === null).reduce((n, b) => n + b.durasi, 0);
    if (belum > 0) throw new ApiError(400, `Masih ada ${belum} JP yang belum terjadwal.`);
    if (cekBentrok(isi.masalah, isi.bloks).length > 0) throw new ApiError(400, "Masih ada jadwal yang bentrok.");
    if (cekSelisih(isi.masalah, isi.bloks).length > 0)
      throw new ApiError(400, "Isi jadwal belum sama dengan penugasan terbaru. Sesuaikan lebih dulu.");
    const target = cekTarget(isi.masalah).length;
    if (target > 0) throw new ApiError(400, `JP ${target} guru belum sesuai target. Perbaiki penugasan atau target guru lebih dulu.`);
    const waktu = await ambilHari();
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.jadwal.updateMany({
        where: { id, versi: versi ?? isi.jadwal.versi },
        data: { status: "FINAL", finalAt: new Date(), waktu: waktu as any, versi: { increment: 1 } },
      });
      if (count === 0) throw new ApiError(409, "Jadwal baru saja diubah orang lain. Muat ulang halaman ini.");
      // Hanya satu jadwal final yang berlaku.
      await tx.jadwal.updateMany({ where: { id: { not: id }, status: "FINAL" }, data: { status: "ARSIP" } });
    });
  }
});

export const DELETE = api("jadwal.kelola", async ({ params }) => {
  const id = idDari(params.id);
  const j = await prisma.jadwal.findUniqueOrThrow({ where: { id } });
  if (j.status === "FINAL") throw new ApiError(400, "Jadwal final tidak bisa dihapus. Kembalikan ke draf lebih dulu.");
  await prisma.jadwal.delete({ where: { id } });
});
