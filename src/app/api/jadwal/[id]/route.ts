import * as z from "zod";
import { ApiError, api, idDari } from "@/lib/api-handler";
import { ambilHari, ambilJadwal } from "@/lib/data";
import { Konteks, Papan, alasanBelum, cekBentrok, cekSelisih, cekTarget } from "@/lib/engine";
import { hasPermission } from "@/lib/permissions";
import { db } from "@/lib/db";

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
    ? await db()
        .orm.public.RiwayatJadwal.select("id", "deskripsi", "oleh", "createdAt")
        .where({ jadwalId: jadwal.id })
        .orderBy((r) => r.id.desc())
        .limit(20)
        .all()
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
  if (nama) await db().orm.public.Jadwal.where({ id }).updateFirst({ nama });
  if (status === "DRAFT") await db().orm.public.Jadwal.where({ id }).updateFirst({ status, finalAt: null });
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
    await db().transaction(async (tx) => {
      const count = await tx.orm.public.Jadwal
        .where({ id, versi: versi ?? isi.jadwal.versi })
        .updateAndCount((j, { fns }) => ({
          status: "FINAL" as const,
          finalAt: new Date(),
          waktu: waktu as never,
          versi: fns.raw`${j.versi} + 1`.returns("pg/int4@1"),
        }));
      if (count === 0) throw new ApiError(409, "Jadwal baru saja diubah orang lain. Muat ulang halaman ini.");
      // Hanya satu jadwal final yang berlaku.
      await tx.orm.public.Jadwal
        .where({ status: "FINAL" })
        .where((j) => j.id.neq(id))
        .updateAll({ status: "ARSIP" });
    });
  }
});

export const DELETE = api("jadwal.kelola", async ({ params }) => {
  const id = idDari(params.id);
  const j = await db().orm.public.Jadwal.first({ id });
  if (!j) throw new ApiError(404, "Data tidak ditemukan");
  if (j.status === "FINAL") throw new ApiError(400, "Jadwal final tidak bisa dihapus. Kembalikan ke draf lebih dulu.");
  await db().orm.public.Jadwal.where({ id }).deleteFirst();
});
