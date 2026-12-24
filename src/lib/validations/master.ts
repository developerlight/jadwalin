import * as z from "zod";
import "../zod-id";

const teks = (label: string, maks = 100) =>
  z.string().trim().min(1, `${label} harus diisi`).max(maks, `${label} maksimal ${maks} karakter`);
const kode = teks("Kode", 12).transform((v) => v.toUpperCase());
const angka = (label: string, min: number, maks: number) =>
  z
    .number({ error: `${label} harus berupa angka` })
    .int(`${label} harus bilangan bulat`)
    .min(min, `${label} minimal ${min}`)
    .max(maks, `${label} maksimal ${maks}`);
const ids = z.array(z.number().int().positive()).default([]);

export const skemaMaster = {
  jurusan: z.object({ kode, nama: teks("Nama") }),
  guru: z
    .object({
      kode,
      nama: teks("Nama"),
      nip: z.string().trim().max(30, "NIP maksimal 30 karakter").default(""),
      targetJp: angka("Target JP", 0, 80),
      maxJp: angka("Batas maksimal JP", 1, 80),
      maxJpHari: angka("Batas JP per hari", 1, 20).nullable().default(null),
    })
    .refine((g) => g.maxJp >= g.targetJp, {
      message: "Batas maksimal JP tidak boleh lebih kecil dari target",
      path: ["maxJp"],
    }),
  kelas: z.object({
    nama: teks("Nama kelas", 30),
    tingkat: teks("Tingkat", 10),
    jurusanId: z.number({ error: "Pilih jurusan" }).int().positive("Pilih jurusan"),
    waliKelasId: z.number().int().positive().nullable().default(null),
  }),
  lab: z.object({ kode, nama: teks("Nama"), jurusanIds: ids, kelasIds: ids }),
  mapel: z.object({
    kode,
    nama: teks("Nama"),
    prioritas: z.enum(["TINGGI", "SEDANG", "RENDAH"]),
    durasiIdeal: angka("Durasi per pertemuan", 1, 8),
    bolehDipecah: z.boolean(),
    butuhLab: z.boolean(),
    labIds: ids,
  }),
};

export type JenisMaster = keyof typeof skemaMaster;

export const skemaPenugasan = z.object({
  guruId: z.number({ error: "Pilih guru" }).int().positive("Pilih guru"),
  kelasId: z.number({ error: "Pilih kelas" }).int().positive("Pilih kelas"),
  mapelId: z.number({ error: "Pilih mapel" }).int().positive("Pilih mapel"),
  jp: angka("JP per minggu", 1, 40),
});

export const skemaHari = z.object({
  hari: z.number().int().min(1).max(7),
  aktif: z.boolean(),
  jamMulai: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam mulai tidak valid"),
  slots: z
    .array(
      z.object({
        tipe: z.enum(["JP", "ISTIRAHAT", "KEGIATAN"]),
        nama: z.string().trim().max(40, "Nama kegiatan maksimal 40 karakter").optional(),
        durasi: angka("Durasi", 5, 240),
      }),
    )
    .max(30, "Maksimal 30 baris per hari"),
});

const opsional = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} karakter`);
export const skemaPengaturan = z.object({
  namaSekolah: teks("Nama sekolah"),
  alamat: opsional(200),
  kota: opsional(50),
  tahunAjaran: z.string().regex(/^\d{4}\/\d{4}$/, "Tulis tahun ajaran seperti 2026/2027"),
  semester: z.enum(["Ganjil", "Genap"]),
  ttd1Jabatan: opsional(60),
  ttd1Nama: opsional(100),
  ttd1Nip: opsional(30),
  ttd2Jabatan: opsional(60),
  ttd2Nama: opsional(100),
  ttd2Nip: opsional(30),
  bolehLewatIstirahat: z.boolean(),
  mapelBedaHari: z.boolean(),
});
