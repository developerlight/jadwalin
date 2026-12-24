import * as z from "zod";
import { ApiError, api } from "@/lib/api-handler";
import { ambilMasalah, ambilPengaturan, keBaris, keBlok } from "@/lib/data";
import { cekKesiapan, susunJadwal } from "@/lib/engine";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const maxDuration = 120;

export const GET = api("jadwal", async ({ user }) => {
  const kelola = await hasPermission(user.id, "jadwal.kelola");
  const [data, blok] = await Promise.all([
    prisma.jadwal.findMany({
      where: kelola ? {} : { status: "FINAL" },
      select: { id: true, nama: true, status: true, tahunAjaran: true, semester: true, createdAt: true, updatedAt: true, finalAt: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.jadwalBlok.groupBy({ by: ["jadwalId"], where: { hari: null }, _sum: { durasi: true } }),
  ]);
  const belum = new Map(blok.map((b) => [b.jadwalId, b._sum.durasi ?? 0]));
  return { data: data.map((j) => ({ ...j, jpBelum: belum.get(j.id) ?? 0 })) };
});

const skema = z.object({
  nama: z.string().trim().min(1, "Nama jadwal harus diisi").max(80, "Nama jadwal maksimal 80 karakter"),
  detik: z.number().int().min(3).max(60),
  dasarId: z.number().int().positive().nullable().default(null),
});

// Penyusunan memakai CPU penuh, jadi hanya satu yang boleh berjalan di tiap proses server.
let sedangMenyusun = false;

/** Menyusun jadwal baru. Kemajuan dikirim per baris JSON, baris terakhir berisi id jadwal atau error. */
export const POST = api("jadwal.kelola", async ({ req }) => {
  const { nama, detik, dasarId } = skema.parse(await req.json());
  if (sedangMenyusun) throw new ApiError(409, "Jadwal lain sedang disusun. Tunggu sebentar lalu coba lagi.");
  sedangMenyusun = true;
  try {
    const [masalah, atur] = await Promise.all([ambilMasalah(), ambilPengaturan()]);
    const fatal = cekKesiapan(masalah).find((t) => t.judul === "Jam sekolah belum diatur" || t.judul === "Belum ada penugasan");
    if (fatal) throw new ApiError(400, `${fatal.judul}. ${fatal.detail}`);
    const terkunci = dasarId
      ? (await prisma.jadwalBlok.findMany({ where: { jadwalId: dasarId, terkunci: true } })).map(keBlok)
      : [];

    const enc = new TextEncoder();
    const batal = new AbortController();
    const arus = new ReadableStream({
      async start(c) {
        const kirim = (x: object) => {
          if (!batal.signal.aborted) c.enqueue(enc.encode(JSON.stringify(x) + "\n"));
        };
        try {
          const bloks = await susunJadwal(masalah, {
            detik,
            terkunci,
            benih: Date.now() % 1_000_000,
            sinyal: batal.signal,
            maju: kirim,
          });
          const jadwal = await prisma.$transaction(async (tx) => {
            const j = await tx.jadwal.create({ data: { nama, tahunAjaran: atur.tahunAjaran, semester: atur.semester } });
            await tx.jadwalBlok.createMany({ data: bloks.map((b) => keBaris(j.id, b)) });
            return j;
          });
          kirim({ id: jadwal.id });
        } catch (e) {
          if (!batal.signal.aborted) {
            console.error(e);
            kirim({ error: "Jadwal gagal disimpan. Data mungkin berubah saat penyusunan, coba buat lagi." });
          }
        } finally {
          sedangMenyusun = false;
          if (!batal.signal.aborted) c.close();
        }
      },
      cancel() {
        batal.abort();
      },
    });
    return new Response(arus, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
    });
  } catch (e) {
    sedangMenyusun = false;
    throw e;
  }
});
