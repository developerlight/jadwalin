import { prisma } from "@/lib/prisma";
import type { Blok, HariWaktu, Masalah } from "@/lib/engine";
import type { JadwalBlok, Prisma } from "@/generated/prisma/client";

export async function ambilPengaturan() {
  return prisma.pengaturanSekolah.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}

export async function ambilHari(): Promise<HariWaktu[]> {
  const hari = await prisma.hariSekolah.findMany({ where: { aktif: true }, orderBy: { hari: "asc" } });
  return hari.map((h) => ({ hari: h.hari, jamMulai: h.jamMulai, slots: h.slots as unknown as HariWaktu["slots"] }));
}

/** Mengumpulkan data master menjadi masukan mesin penjadwalan. */
export async function ambilMasalah(waktu?: HariWaktu[] | null): Promise<Masalah> {
  const [hari, atur, guru, kelas, mapel, lab, tugas, larangan] = await Promise.all([
    waktu ? Promise.resolve(waktu) : ambilHari(),
    ambilPengaturan(),
    prisma.guru.findMany({
      select: { id: true, kode: true, nama: true, targetJp: true, maxJp: true, maxJpHari: true },
      orderBy: { nama: "asc" },
    }),
    prisma.kelas.findMany({
      select: { id: true, nama: true, tingkat: true, jurusanId: true },
      orderBy: { nama: "asc" },
    }),
    prisma.mapel.findMany({ include: { lab: { select: { id: true } } }, orderBy: { nama: "asc" } }),
    prisma.lab.findMany({
      include: { jurusan: { select: { id: true } }, kelas: { select: { id: true } } },
      orderBy: { nama: "asc" },
    }),
    prisma.penugasan.findMany({
      select: { id: true, guruId: true, kelasId: true, mapelId: true, jp: true },
      orderBy: { id: "asc" },
    }),
    prisma.larangan.findMany({ select: { tipe: true, refId: true, hari: true, jpKe: true } }),
  ]);
  return {
    hari,
    guru,
    kelas: kelas.sort((a, b) => a.nama.localeCompare(b.nama, "id", { numeric: true })),
    mapel: mapel.map((m) => ({
      id: m.id,
      kode: m.kode,
      nama: m.nama,
      prioritas: m.prioritas,
      durasiIdeal: m.durasiIdeal,
      bolehDipecah: m.bolehDipecah,
      butuhLab: m.butuhLab,
      labIds: m.lab.map((l) => l.id),
    })),
    lab: lab.map((l) => ({
      id: l.id,
      kode: l.kode,
      nama: l.nama,
      jurusanIds: l.jurusan.map((x) => x.id),
      kelasIds: l.kelas.map((x) => x.id),
    })),
    tugas,
    larangan,
    aturan: { bolehLewatIstirahat: atur.bolehLewatIstirahat, mapelBedaHari: atur.mapelBedaHari },
  };
}

export function keBlok(r: JadwalBlok): Blok {
  return {
    id: r.id,
    tugasId: r.penugasanId,
    guruId: r.guruId,
    kelasId: r.kelasId,
    mapelId: r.mapelId,
    labId: r.labId,
    durasi: r.durasi,
    hari: r.hari,
    mulai: r.mulai,
    terkunci: r.terkunci,
  };
}

export function keBaris(jadwalId: number, b: Blok): Prisma.JadwalBlokCreateManyInput {
  return {
    jadwalId,
    penugasanId: b.tugasId,
    guruId: b.guruId,
    kelasId: b.kelasId,
    mapelId: b.mapelId,
    labId: b.hari === null ? null : b.labId,
    durasi: b.durasi,
    hari: b.hari,
    mulai: b.mulai,
    terkunci: b.hari !== null && b.terkunci,
  };
}

export async function ambilJadwal(id: number, hanyaFinal = false) {
  const jadwal = await prisma.jadwal.findFirst({
    where: { id, ...(hanyaFinal ? { status: "FINAL" as const } : {}) },
    include: { blok: { orderBy: { id: "asc" } } },
  });
  if (!jadwal) return null;
  const waktu = jadwal.status === "DRAFT" ? null : (jadwal.waktu as unknown as HariWaktu[] | null);
  const masalah = await ambilMasalah(waktu);
  // Penugasan yang dihapus lalu dibuat lagi mendapat id baru. Bloknya disambung lagi lewat guru, kelas, dan mapel.
  const kunci = (x: { guruId: number; kelasId: number; mapelId: number }) => `${x.guruId}:${x.kelasId}:${x.mapelId}`;
  const tugas = new Map(masalah.tugas.map((t) => [kunci(t), t.id]));
  const bloks = jadwal.blok.map(keBlok).map((b) => (b.tugasId === null ? { ...b, tugasId: tugas.get(kunci(b)) ?? null } : b));
  return { jadwal, bloks, masalah };
}
