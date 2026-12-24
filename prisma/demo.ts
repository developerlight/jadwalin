import "dotenv/config";
import { db } from "./db";
import { HARI_BAWAAN } from "../src/lib/contoh";
import { dataSmk } from "../src/lib/contoh-smk";

const GANTI = process.argv.includes("--ganti");

/**
 * Mengisi data contoh SMK. Berhenti bila data sekolah sudah terisi, agar data asli tidak tercampur.
 * Dengan --ganti, data sekolah dan semua jadwal dihapus lalu diisi ulang. Akun dan pengaturan sekolah tetap.
 */
async function main() {
  const d = db;
  const jumlah = async () => {
    const [guru, kelas, mapel, jurusan, lab] = await Promise.all([
      d.orm.public.Guru.aggregate((a) => ({ n: a.count() })),
      d.orm.public.Kelas.aggregate((a) => ({ n: a.count() })),
      d.orm.public.Mapel.aggregate((a) => ({ n: a.count() })),
      d.orm.public.Jurusan.aggregate((a) => ({ n: a.count() })),
      d.orm.public.Lab.aggregate((a) => ({ n: a.count() })),
    ]);
    return guru.n + kelas.n + mapel.n + jurusan.n + lab.n;
  };
  const ada = (await jumlah()) > 0;
  if (ada && !GANTI) {
    console.log("Data sekolah sudah terisi. Data contoh tidak ditambahkan.");
    console.log("Untuk menghapus semua data sekolah dan jadwal lalu menggantinya: npm run db:demo -- --ganti");
    return;
  }
  const data = dataSmk();
  await d.transaction(async (tx) => {
    if (GANTI) {
      // Jadwal lebih dulu, karena bloknya menunjuk ke data lain.
      await tx.orm.public.RiwayatJadwal.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.JadwalBlok.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Jadwal.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Penugasan.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Larangan.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.KelasToLab.where((r) => r.A.isNotNull()).deleteAll();
      await tx.orm.public.JurusanToLab.where((r) => r.A.isNotNull()).deleteAll();
      await tx.orm.public.LabToMapel.where((r) => r.A.isNotNull()).deleteAll();
      await tx.orm.public.Kelas.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Guru.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Mapel.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Lab.where((r) => r.id.isNotNull()).deleteAll();
      await tx.orm.public.Jurusan.where((r) => r.id.isNotNull()).deleteAll();
      for (const { hari, slots, ...h } of HARI_BAWAAN) {
        const isi = { ...h, slots: slots as unknown as never };
        await tx.orm.public.HariSekolah.upsert({ create: { hari, ...isi }, update: isi });
      }
      console.log("Data lama dihapus.");
    }
    await tx.orm.public.Jurusan.createAll(data.jurusan.map((j) => ({ kode: j.kode, nama: j.nama })));
    const j = new Map((await tx.orm.public.Jurusan.all()).map((x) => [x.kode, x.id]));
    for (const l of data.lab)
      await tx.orm.public.Lab.create({
        kode: l.kode,
        nama: l.nama,
        jurusan: (jr) => jr.connect(l.jurusan.map((k) => ({ id: j.get(k)! }))),
      });
    const ruang = new Map((await tx.orm.public.Lab.all()).map((x) => [x.kode, x.id]));
    for (const { kode, nama, prioritas, durasiIdeal, butuhLab, lab } of data.mapel)
      await tx.orm.public.Mapel.create({
        kode,
        nama,
        prioritas,
        durasiIdeal,
        butuhLab,
        lab: (lb) => lb.connect((lab ?? []).map((k) => ({ id: ruang.get(k)! }))),
      });
    await tx.orm.public.Guru.createAll(data.guru);
    const wali = new Map((await tx.orm.public.Guru.all()).map((x) => [x.kode, x.id]));
    await tx.orm.public.Kelas.createAll(
      data.kelas.map((k) => ({ nama: k.nama, tingkat: k.tingkat, jurusanId: j.get(k.jurusan)!, waliKelasId: k.wali ? (wali.get(k.wali) ?? null) : null })),
    );
    const [g, k, m] = await Promise.all([
      tx.orm.public.Guru.all(),
      tx.orm.public.Kelas.all(),
      tx.orm.public.Mapel.all(),
    ]);
    await tx.orm.public.Penugasan.createAll(
      data.tugas.map((t) => ({
        guruId: g.find((x) => x.kode === t.guru)!.id,
        kelasId: k.find((x) => x.nama === t.kelas)!.id,
        mapelId: m.find((x) => x.kode === t.mapel)!.id,
        jp: t.jp,
      })),
    );
    await tx.orm.public.PengaturanSekolah.where({ id: 1 }).where({ namaSekolah: "" }).updateAll({
      namaSekolah: "SMK Contoh",
      tahunAjaran: "2026/2027",
      semester: "Genap",
      ttd1Nama: "[Nama kepala sekolah]",
      ttd2Nama: "[Nama waka kurikulum]",
    });
  });
  console.log(`Data contoh ditambahkan: ${data.kelas.length} kelas, ${data.guru.length} guru, ${data.tugas.length} penugasan.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.close());
