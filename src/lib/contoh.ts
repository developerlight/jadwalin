import type { Masalah, Prioritas, Slot } from "./engine/types";

/** Bentuk data contoh, dipakai oleh `npm run db:demo` dan tes. */
export interface DataContoh {
  jurusan: { kode: string; nama: string }[];
  kelas: { nama: string; tingkat: string; jurusan: string; wali?: string }[];
  lab: { kode: string; nama: string; jurusan: string[] }[];
  mapel: {
    kode: string;
    nama: string;
    prioritas: Prioritas;
    durasiIdeal: number;
    butuhLab: boolean;
    /** Kode lab yang diizinkan. Kosong berarti semua lab yang mengizinkan kelasnya. */
    lab?: string[];
  }[];
  guru: { kode: string; nama: string; targetJp: number; maxJp: number }[];
  tugas: { guru: string; kelas: string; mapel: string; jp: number }[];
}

const jp = (n: number): Slot[] => Array.from({ length: n }, () => ({ tipe: "JP", durasi: 45 }));
const istirahat = (durasi: number, nama = "Istirahat"): Slot => ({ tipe: "ISTIRAHAT", nama, durasi });

type HariBawaan = { hari: number; aktif: boolean; jamMulai: string; slots: Slot[] };

/** Senin sampai Sabtu dengan satu kali istirahat. Upacara menggantikan satu JP, jadi istirahat tetap pukul 10.00 setiap hari. */
export const HARI_BAWAAN: HariBawaan[] = [
  { hari: 1, aktif: true, jamMulai: "07:00", slots: [{ tipe: "KEGIATAN", nama: "Upacara", durasi: 45 }, ...jp(3), istirahat(30), ...jp(4)] },
  ...[2, 3, 4].map((hari) => ({ hari, aktif: true, jamMulai: "07:00", slots: [...jp(4), istirahat(30), ...jp(4)] })),
  { hari: 5, aktif: true, jamMulai: "07:00", slots: [...jp(4), istirahat(15), ...jp(2)] },
  { hari: 6, aktif: true, jamMulai: "07:00", slots: [...jp(4), istirahat(30), ...jp(2)] },
  { hari: 7, aktif: false, jamMulai: "07:00", slots: jp(4) },
];

/** Jam sekolah lima hari khusus untuk tes mesin. */
const HARI_UJI: HariBawaan[] = [
  {
    hari: 1,
    aktif: true,
    jamMulai: "07:00",
    slots: [{ tipe: "KEGIATAN", nama: "Upacara", durasi: 45 }, ...jp(4), istirahat(15), ...jp(3), istirahat(45, "Istirahat dan salat"), ...jp(2)],
  },
  ...[2, 3, 4].map((hari) => ({
    hari,
    aktif: true,
    jamMulai: "07:00",
    slots: [...jp(4), istirahat(15), ...jp(4), istirahat(45, "Istirahat dan salat"), ...jp(2)],
  })),
  { hari: 5, aktif: true, jamMulai: "07:00", slots: [...jp(4), istirahat(15), ...jp(2)] },
  { hari: 6, aktif: false, jamMulai: "07:00", slots: jp(4) },
  { hari: 7, aktif: false, jamMulai: "07:00", slots: jp(4) },
];

/** Data kecil dua jurusan untuk tes mesin. */
export function dataContoh(rombel = 2): DataContoh {
  const jurusan = [
    { kode: "RPL", nama: "Rekayasa Perangkat Lunak" },
    { kode: "TKJ", nama: "Teknik Komputer dan Jaringan" },
  ];
  const kelas = ["X", "XI", "XII"].flatMap((t) =>
    jurusan.flatMap((j) =>
      Array.from({ length: rombel }, (_, i) => ({ nama: `${t} ${j.kode} ${i + 1}`, tingkat: t, jurusan: j.kode })),
    ),
  );
  const umum = (kode: string, nama: string, jpMinggu: number, prioritas: Prioritas = "SEDANG", durasiIdeal = 2) => ({
    kode,
    nama,
    prioritas,
    durasiIdeal,
    butuhLab: false,
    jp: jpMinggu,
  });
  const mapel: (DataContoh["mapel"][number] & { jp: number; jurusan?: string })[] = [
    { kode: "PRPL", nama: "Produktif RPL", prioritas: "TINGGI", durasiIdeal: 4, butuhLab: true, jp: 12, jurusan: "RPL" },
    { kode: "PTKJ", nama: "Produktif TKJ", prioritas: "TINGGI", durasiIdeal: 4, butuhLab: true, jp: 12, jurusan: "TKJ" },
    umum("PKK", "Projek Kreatif dan Kewirausahaan", 4, "TINGGI", 4),
    umum("MTK", "Matematika", 4),
    umum("BIN", "Bahasa Indonesia", 4),
    umum("BIG", "Bahasa Inggris", 4),
    umum("PAI", "Pendidikan Agama", 3, "SEDANG", 3),
    umum("PPKN", "Pendidikan Pancasila", 2, "RENDAH"),
    umum("PJOK", "Pendidikan Jasmani", 2, "RENDAH"),
    umum("SEJ", "Sejarah", 2, "RENDAH"),
    umum("SBD", "Seni Budaya", 2, "RENDAH"),
    umum("BK", "Bimbingan Konseling", 1, "RENDAH", 1),
  ];
  const lab = [
    { kode: "LAB1", nama: "Lab Komputer 1", jurusan: ["RPL"] },
    { kode: "LAB2", nama: "Lab Komputer 2", jurusan: ["RPL"] },
    { kode: "LAB3", nama: "Lab Jaringan 1", jurusan: ["TKJ"] },
    { kode: "LAB4", nama: "Lab Jaringan 2", jurusan: ["TKJ"] },
  ];

  const guru: DataContoh["guru"] = [];
  const tugas: DataContoh["tugas"] = [];
  for (const m of mapel) {
    let sekarang: (typeof guru)[number] | null = null;
    let ke = 0;
    for (const k of kelas) {
      if (m.jurusan && m.jurusan !== k.jurusan) continue;
      if (!sekarang || sekarang.targetJp + m.jp > 24) {
        ke++;
        sekarang = { kode: `${m.kode}${ke}`, nama: `Guru ${m.nama} ${ke}`, targetJp: 0, maxJp: 28 };
        guru.push(sekarang);
      }
      sekarang.targetJp += m.jp;
      tugas.push({ guru: sekarang.kode, kelas: k.nama, mapel: m.kode, jp: m.jp });
    }
  }
  return { jurusan, kelas, lab, mapel, guru, tugas };
}

/** Mengubah data contoh menjadi masukan mesin tanpa database, untuk tes. */
export const masalahContoh = (rombel = 2) => keMasalah(dataContoh(rombel), HARI_UJI);

export function keMasalah(d: DataContoh, hari = HARI_BAWAAN): Masalah {
  const ke = <T,>(a: T[], f: (x: T) => boolean) => a.findIndex(f) + 1;
  return {
    hari: hari.filter((h) => h.aktif),
    guru: d.guru.map((g, i) => ({ id: i + 1, ...g, maxJpHari: null })),
    kelas: d.kelas.map((k, i) => ({ id: i + 1, nama: k.nama, tingkat: k.tingkat, jurusanId: ke(d.jurusan, (j) => j.kode === k.jurusan) })),
    mapel: d.mapel.map((m, i) => ({
      id: i + 1,
      kode: m.kode,
      nama: m.nama,
      prioritas: m.prioritas,
      durasiIdeal: m.durasiIdeal,
      bolehDipecah: true,
      butuhLab: m.butuhLab,
      labIds: (m.lab ?? []).map((x) => ke(d.lab, (l) => l.kode === x)),
    })),
    lab: d.lab.map((l, i) => ({
      id: i + 1,
      kode: l.kode,
      nama: l.nama,
      jurusanIds: l.jurusan.map((k) => ke(d.jurusan, (j) => j.kode === k)),
      kelasIds: [],
    })),
    tugas: d.tugas.map((t, i) => ({
      id: i + 1,
      guruId: ke(d.guru, (g) => g.kode === t.guru),
      kelasId: ke(d.kelas, (k) => k.nama === t.kelas),
      mapelId: ke(d.mapel, (m) => m.kode === t.mapel),
      jp: t.jp,
    })),
    larangan: [],
    aturan: { bolehLewatIstirahat: true, mapelBedaHari: true },
  };
}
