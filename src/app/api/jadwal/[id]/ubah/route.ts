import * as z from "zod";
import { ApiError, api, idDari } from "@/lib/api-handler";
import { ambilJadwal, keBaris } from "@/lib/data";
import {
  Konteks,
  Papan,
  belah,
  cekBentrok,
  labelPosisi,
  selaraskan,
  type Blok,
  type Masalah,
} from "@/lib/engine";
import { db } from "@/lib/db";

const blok = z.object({
  id: z.number().int(),
  tugasId: z.number().int().nullable(),
  guruId: z.number().int(),
  kelasId: z.number().int(),
  mapelId: z.number().int(),
  labId: z.number().int().nullable(),
  durasi: z.number().int().min(1).max(20),
  hari: z.number().int().min(1).max(7).nullable(),
  mulai: z.number().int().min(1).nullable(),
  terkunci: z.boolean(),
});
const satu = { versi: z.number().int(), blokId: z.number().int() };
const skema = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("TERAPKAN"), versi: z.number().int(), bloks: z.array(blok).max(5000), deskripsi: z.string().max(200) }),
  z.object({ aksi: z.literal("KUNCI"), ...satu, terkunci: z.boolean() }),
  z.object({ aksi: z.literal("BELAH"), ...satu }),
  z.object({ aksi: z.literal("LEPAS"), ...satu }),
  z.object({ aksi: z.literal("SELARASKAN"), versi: z.number().int() }),
  z.object({ aksi: z.literal("URUNGKAN"), versi: z.number().int() }),
]);

export const POST = api("jadwal.kelola", async ({ req, params, user }) => {
  const id = idDari(params.id);
  const minta = skema.parse(await req.json());
  const isi = await ambilJadwal(id);
  if (!isi) throw new ApiError(404, "Jadwal tidak ditemukan");
  if (isi.jadwal.status !== "DRAFT") throw new ApiError(400, "Hanya jadwal draf yang bisa diubah");
  const { bloks, masalah } = isi;
  let baru: Blok[];
  let deskripsi = "";
  let hapusRiwayatId: number | null = null;

  if (minta.aksi === "TERAPKAN") {
    baru = minta.bloks;
    deskripsi = minta.deskripsi;
    periksaIsi(masalah, bloks, baru);
  } else if (minta.aksi === "SELARASKAN") {
    baru = selaraskan(masalah, bloks);
    deskripsi = "Menyesuaikan dengan penugasan terbaru";
  } else if (minta.aksi === "URUNGKAN") {
    const r = await db()
      .orm.public.RiwayatJadwal.where({ jadwalId: id })
      .orderBy((x) => x.id.desc())
      .first();
    if (!r) throw new ApiError(400, "Belum ada perubahan yang bisa diurungkan");
    hapusRiwayatId = r.id;
    baru = await pulihkan(r.sebelum as unknown as Blok[]);
  } else {
    const b = bloks.find((x) => x.id === minta.blokId);
    if (!b) throw new ApiError(404, "Jadwal yang dipilih tidak ditemukan");
    const nama = `${masalah.mapel.find((m) => m.id === b.mapelId)?.nama} ${masalah.kelas.find((k) => k.id === b.kelasId)?.nama}`;
    if (minta.aksi === "KUNCI") {
      if (b.hari === null) throw new ApiError(400, "Jadwal yang belum punya waktu tidak bisa dikunci");
      baru = bloks.map((x) => (x === b ? { ...x, terkunci: minta.terkunci } : x));
      deskripsi = `${minta.terkunci ? "Mengunci" : "Membuka kunci"} ${nama}`;
    } else {
      if (b.terkunci) throw new ApiError(400, "Jadwal ini terkunci. Buka kuncinya lebih dulu.");
      if (minta.aksi === "LEPAS") {
        baru = bloks.map((x) => (x === b ? { ...x, hari: null, mulai: null, labId: null } : x));
        deskripsi = `Melepas ${nama} dari ${labelPosisi(b.hari, b.mulai, b.durasi)}`;
      } else {
        const d = belah(b.durasi);
        if (!d) throw new ApiError(400, "Pertemuan 1 JP tidak bisa dipecah");
        // Bagian kedua masuk daftar belum terjadwal supaya bisa ditempatkan di hari lain.
        baru = bloks.flatMap((x) =>
          x === b ? [{ ...x, durasi: d[0] }, { ...x, id: -1, durasi: d[1], hari: null, mulai: null, labId: null }] : [x],
        );
        deskripsi = `Memecah ${nama} ${b.durasi} JP menjadi ${d[0]}+${d[1]}`;
      }
    }
  }

  await db().transaction(async (tx) => {
    const count = await tx.orm.public.Jadwal
      .where({ id, versi: minta.versi, status: "DRAFT" })
      .updateAndCount((j, { fns }) => ({ versi: fns.raw`${j.versi} + 1`.returns("pg/int4@1") }));
    if (count === 0) throw new ApiError(409, "Jadwal baru saja diubah orang lain. Muat ulang halaman ini.");
    await tx.orm.public.JadwalBlok.where({ jadwalId: id }).deleteAll();
    if (baru.length) await tx.orm.public.JadwalBlok.createAll(baru.map((b) => keBaris(id, b)));
    if (hapusRiwayatId) await tx.orm.public.RiwayatJadwal.where({ id: hapusRiwayatId }).deleteFirst();
    else await tx.orm.public.RiwayatJadwal.create({ jadwalId: id, deskripsi, oleh: user.nama, sebelum: bloks as never });
  });
});

/** Susunan dari browser hanya boleh memindahkan atau memecah, tidak mengubah isi maupun menimbulkan bentrok. */
function periksaIsi(m: Masalah, lama: Blok[], baru: Blok[]) {
  const hitung = (a: Blok[]) => {
    const jp = new Map<string, number>();
    for (const b of a) {
      const k = `${b.tugasId}|${b.guruId}|${b.kelasId}|${b.mapelId}`;
      jp.set(k, (jp.get(k) ?? 0) + b.durasi);
    }
    return jp;
  };
  const [a, b] = [hitung(lama), hitung(baru)];
  if (a.size !== b.size || [...a].some(([k, v]) => b.get(k) !== v))
    throw new ApiError(400, "Susunan tidak sesuai dengan isi jadwal. Muat ulang halaman ini.");
  if (baru.some((x) => (x.hari === null) !== (x.mulai === null))) throw new ApiError(400, "Posisi jadwal tidak lengkap");
  const bentrok = cekBentrok(m, baru);
  if (bentrok.length > 0) throw new ApiError(400, `Susunan ini menimbulkan bentrok. ${bentrok[0].pesan}`);
  // Papan memindahkan blok bentrok ke daftar belum terjadwal, jadi kunci lama yang sudah bentrok tidak ikut dituntut.
  const sah = new Papan(new Konteks(m), lama);
  for (const k of sah.bloks.values()) {
    if (!k.terkunci || k.hari === null) continue;
    const tetap = baru.some((x) => x.tugasId === k.tugasId && x.hari === k.hari && x.mulai === k.mulai && x.durasi === k.durasi && x.labId === k.labId && x.terkunci);
    if (!tetap) throw new ApiError(400, "Susunan ini memindahkan jadwal yang terkunci");
  }
}

/** Data master bisa terhapus setelah riwayat disimpan, jadi rujukannya diperiksa dulu. */
async function pulihkan(bloks: Blok[]): Promise<Blok[]> {
  const d = db();
  const [tugas, guru, kelas, mapel, lab] = await Promise.all([
    d.orm.public.Penugasan.select("id").all(),
    d.orm.public.Guru.select("id").all(),
    d.orm.public.Kelas.select("id").all(),
    d.orm.public.Mapel.select("id").all(),
    d.orm.public.Lab.select("id").all(),
  ].map(async (p) => new Set((await p).map((x) => x.id))));
  if (bloks.some((b) => !guru.has(b.guruId) || !kelas.has(b.kelasId) || !mapel.has(b.mapelId) || (b.labId !== null && !lab.has(b.labId))))
    throw new ApiError(400, "Perubahan ini tidak bisa diurungkan karena data guru, kelas, mapel, atau lab sudah dihapus");
  return bloks.map((b) => ({ ...b, tugasId: b.tugasId !== null && tugas.has(b.tugasId) ? b.tugasId : null }));
}
