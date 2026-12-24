import { db } from "@/lib/db";
import type { Blok, HariWaktu, Masalah } from "@/lib/engine";
import type { Models } from "@/prisma/contract";

export async function ambilPengaturan() {
  return db().orm.public.PengaturanSekolah.upsert({ create: { id: 1 }, update: {} });
}

export async function ambilHari(): Promise<HariWaktu[]> {
  const hari = await db()
    .orm.public.HariSekolah.where({ aktif: true })
    .orderBy((h) => h.hari.asc())
    .all();
  return hari.map((h) => ({ hari: h.hari, jamMulai: h.jamMulai, slots: h.slots as unknown as HariWaktu["slots"] }));
}

/** Mengumpulkan data master menjadi masukan mesin penjadwalan. */
export async function ambilMasalah(waktu?: HariWaktu[] | null): Promise<Masalah> {
  const d = db();
  const [hari, atur, guru, kelas, mapel, lab, tugas, larangan] = await Promise.all([
    waktu ? Promise.resolve(waktu) : ambilHari(),
    ambilPengaturan(),
    d.orm.public.Guru.select("id", "kode", "nama", "targetJp", "maxJp", "maxJpHari")
      .orderBy((g) => g.nama.asc())
      .all(),
    d.orm.public.Kelas.select("id", "nama", "tingkat", "jurusanId")
      .orderBy((k) => k.nama.asc())
      .all(),
    d.orm.public.Mapel.include("lab", (l) => l.select("id"))
      .orderBy((m) => m.nama.asc())
      .all(),
    d.orm.public.Lab.include("jurusan", (j) => j.select("id"))
      .include("kelas", (k) => k.select("id"))
      .orderBy((l) => l.nama.asc())
      .all(),
    d.orm.public.Penugasan.select("id", "guruId", "kelasId", "mapelId", "jp")
      .orderBy((p) => p.id.asc())
      .all(),
    d.orm.public.Larangan.select("tipe", "refId", "hari", "jpKe").all(),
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

export function keBlok(
  r: Pick<Models.public_JadwalBlok, "id" | "penugasanId" | "guruId" | "kelasId" | "mapelId" | "labId" | "durasi" | "hari" | "mulai" | "terkunci">,
): Blok {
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

/** Baris baru untuk tabel JadwalBlok. */
export type BarisBlok = {
  jadwalId: number;
  penugasanId: number | null;
  guruId: number;
  kelasId: number;
  mapelId: number;
  labId: number | null;
  durasi: number;
  hari: number | null;
  mulai: number | null;
  terkunci: boolean;
};

export function keBaris(jadwalId: number, b: Blok): BarisBlok {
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
  const d = db();
  let kueri = d.orm.public.Jadwal.where({ id });
  if (hanyaFinal) kueri = kueri.where({ status: "FINAL" });
  const jadwal = await kueri.include("blok", (b) => b.orderBy((x) => x.id.asc())).first();
  if (!jadwal) return null;
  const waktu = jadwal.status === "DRAFT" ? null : (jadwal.waktu as unknown as HariWaktu[] | null);
  const masalah = await ambilMasalah(waktu);
  // Penugasan yang dihapus lalu dibuat lagi mendapat id baru. Bloknya disambung lagi lewat guru, kelas, dan mapel.
  const kunci = (x: { guruId: number; kelasId: number; mapelId: number }) => `${x.guruId}:${x.kelasId}:${x.mapelId}`;
  const tugas = new Map(masalah.tugas.map((t) => [kunci(t), t.id]));
  const bloks = jadwal.blok.map(keBlok).map((b) => (b.tugasId === null ? { ...b, tugasId: tugas.get(kunci(b)) ?? null } : b));
  return { jadwal, bloks, masalah };
}
