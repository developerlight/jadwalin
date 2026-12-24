import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { HARI_BAWAAN } from "../src/lib/contoh";
import { dataSmk } from "../src/lib/contoh-smk";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const GANTI = process.argv.includes("--ganti");

/**
 * Mengisi data contoh SMK. Berhenti bila data sekolah sudah terisi, agar data asli tidak tercampur.
 * Dengan --ganti, data sekolah dan semua jadwal dihapus lalu diisi ulang. Akun dan pengaturan sekolah tetap.
 */
async function main() {
  const [guru, kelas, mapel, jurusan, lab] = await Promise.all([
    prisma.guru.count(),
    prisma.kelas.count(),
    prisma.mapel.count(),
    prisma.jurusan.count(),
    prisma.lab.count(),
  ]);
  const ada = guru + kelas + mapel + jurusan + lab > 0;
  if (ada && !GANTI) {
    console.log("Data sekolah sudah terisi. Data contoh tidak ditambahkan.");
    console.log("Untuk menghapus semua data sekolah dan jadwal lalu menggantinya: npm run db:demo -- --ganti");
    return;
  }
  const d = dataSmk();
  await prisma.$transaction(async (tx) => {
    if (GANTI) {
      // Jadwal lebih dulu, karena bloknya menunjuk ke data lain.
      const jadwal = await tx.jadwal.deleteMany();
      await tx.penugasan.deleteMany();
      await tx.larangan.deleteMany();
      await tx.kelas.deleteMany();
      await tx.guru.deleteMany();
      await tx.mapel.deleteMany();
      await tx.lab.deleteMany();
      await tx.jurusan.deleteMany();
      for (const { hari, slots, ...h } of HARI_BAWAAN) {
        const isi = { ...h, slots: slots as object[] };
        await tx.hariSekolah.upsert({ where: { hari }, update: isi, create: { hari, ...isi } });
      }
      console.log(`Data lama dihapus: ${kelas} kelas, ${guru} guru, ${mapel} mapel, ${jadwal.count} jadwal.`);
    }
    await tx.jurusan.createMany({ data: d.jurusan });
    const j = new Map((await tx.jurusan.findMany()).map((x) => [x.kode, x.id]));
    for (const l of d.lab)
      await tx.lab.create({ data: { kode: l.kode, nama: l.nama, jurusan: { connect: l.jurusan.map((k) => ({ kode: k })) } } });
    for (const { kode, nama, prioritas, durasiIdeal, butuhLab, lab } of d.mapel)
      await tx.mapel.create({ data: { kode, nama, prioritas, durasiIdeal, butuhLab, lab: { connect: (lab ?? []).map((k) => ({ kode: k })) } } });
    await tx.guru.createMany({ data: d.guru });
    const wali = new Map((await tx.guru.findMany()).map((x) => [x.kode, x.id]));
    await tx.kelas.createMany({
      data: d.kelas.map((k) => ({ nama: k.nama, tingkat: k.tingkat, jurusanId: j.get(k.jurusan)!, waliKelasId: k.wali ? wali.get(k.wali) : null })),
    });
    const [g, k, m] = await Promise.all([tx.guru.findMany(), tx.kelas.findMany(), tx.mapel.findMany()]);
    await tx.penugasan.createMany({
      data: d.tugas.map((t) => ({
        guruId: g.find((x) => x.kode === t.guru)!.id,
        kelasId: k.find((x) => x.nama === t.kelas)!.id,
        mapelId: m.find((x) => x.kode === t.mapel)!.id,
        jp: t.jp,
      })),
    });
    await tx.pengaturanSekolah.updateMany({
      where: { id: 1, namaSekolah: "" },
      data: { namaSekolah: "SMK Contoh", tahunAjaran: "2026/2027", semester: "Genap", ttd1Nama: "[Nama kepala sekolah]", ttd2Nama: "[Nama waka kurikulum]" },
    });
  }, { timeout: 30_000 });
  console.log(`Data contoh ditambahkan: ${d.kelas.length} kelas, ${d.guru.length} guru, ${d.tugas.length} penugasan.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
