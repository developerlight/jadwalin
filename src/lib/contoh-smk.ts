import type { DataContoh } from "./contoh";
import type { Prioritas } from "./engine/types";

/** Data contoh SMK: 6 jurusan, 26 kelas, 45 guru, 40 JP per kelas. Dipakai oleh `npm run db:demo`. Semua nama bersifat contoh. */

type Tingkat = "X" | "XI" | "XII";
/** JP per minggu untuk kelas X, XI, dan XII. 0 berarti tidak diajarkan. */
type Jp = [x: number, xi: number, xii: number];
interface MapelSmk {
  kode: string;
  nama: string;
  jp: Jp;
  ruang?: string[];
}

const TINGKAT: Tingkat[] = ["X", "XI", "XII"];
const KOMPUTER = ["LAB1", "LAB2", "LAB3", "LAB4"];
const BENGKEL = ["BKL1", "BKL2"];

const JURUSAN: { kode: string; nama: string; rombel: Jp; guru: number; mapel: MapelSmk[] }[] = [
  {
    kode: "AKL",
    nama: "Akuntansi dan Keuangan Lembaga",
    rombel: [2, 2, 2],
    guru: 4,
    mapel: [
      { kode: "DAK", nama: "Dasar Akuntansi", jp: [12, 0, 0] },
      { kode: "AKK", nama: "Akuntansi Keuangan", jp: [0, 8, 8] },
      { kode: "KAK", nama: "Komputer Akuntansi", jp: [0, 4, 4], ruang: KOMPUTER },
      { kode: "PJK", nama: "Perpajakan", jp: [0, 4, 4] },
      { kode: "AKB", nama: "Akuntansi Lembaga", jp: [0, 0, 4] },
    ],
  },
  {
    kode: "BDP",
    nama: "Bisnis Daring dan Pemasaran",
    rombel: [1, 1, 1],
    guru: 2,
    mapel: [
      { kode: "DPM", nama: "Dasar Pemasaran", jp: [12, 0, 0] },
      { kode: "RTL", nama: "Bisnis Ritel", jp: [0, 8, 8] },
      { kode: "PDG", nama: "Pemasaran Digital", jp: [0, 4, 4], ruang: KOMPUTER },
      { kode: "ATR", nama: "Administrasi Transaksi", jp: [0, 4, 4] },
      { kode: "KBS", nama: "Komunikasi Bisnis", jp: [0, 0, 4] },
    ],
  },
  {
    kode: "RPL",
    nama: "Rekayasa Perangkat Lunak",
    rombel: [2, 2, 2],
    guru: 4,
    mapel: [
      { kode: "DRP", nama: "Dasar RPL", jp: [12, 0, 0], ruang: KOMPUTER },
      { kode: "WEB", nama: "Pemrograman Web", jp: [0, 8, 8], ruang: KOMPUTER },
      { kode: "BSD", nama: "Basis Data", jp: [0, 4, 0], ruang: KOMPUTER },
      { kode: "PBO", nama: "Pemrograman Berorientasi Objek", jp: [0, 4, 4], ruang: KOMPUTER },
      { kode: "MOB", nama: "Pemrograman Mobile", jp: [0, 0, 8], ruang: KOMPUTER },
    ],
  },
  {
    kode: "TKR",
    nama: "Teknik Kendaraan Ringan",
    rombel: [2, 2, 1],
    guru: 4,
    mapel: [
      { kode: "GTO", nama: "Gambar Teknik Otomotif", jp: [4, 0, 0] },
      { kode: "DOT", nama: "Dasar Otomotif", jp: [8, 0, 0], ruang: BENGKEL },
      { kode: "MSN", nama: "Pemeliharaan Mesin", jp: [0, 8, 8], ruang: BENGKEL },
      { kode: "SSS", nama: "Pemeliharaan Sasis", jp: [0, 4, 4], ruang: BENGKEL },
      { kode: "KLO", nama: "Kelistrikan Otomotif", jp: [0, 0, 4], ruang: BENGKEL },
      { kode: "MBK", nama: "Manajemen Bengkel", jp: [0, 4, 4] },
    ],
  },
  {
    kode: "PH",
    nama: "Perhotelan",
    rombel: [1, 1, 1],
    guru: 2,
    mapel: [
      { kode: "DPH", nama: "Dasar Perhotelan", jp: [4, 0, 0] },
      { kode: "PDH", nama: "Praktik Dasar Perhotelan", jp: [8, 0, 0], ruang: ["RPH"] },
      { kode: "HKP", nama: "Housekeeping", jp: [0, 8, 8], ruang: ["RPH"] },
      { kode: "FBS", nama: "Food and Beverage Service", jp: [0, 4, 4], ruang: ["RPH"] },
      { kode: "FOF", nama: "Front Office", jp: [0, 4, 4] },
      { kode: "KPW", nama: "Kepariwisataan", jp: [0, 0, 4] },
    ],
  },
  {
    kode: "TPL",
    nama: "Teknik Pengelasan",
    rombel: [1, 1, 1],
    guru: 2,
    mapel: [
      { kode: "GTK", nama: "Gambar Teknik", jp: [4, 0, 0] },
      { kode: "DLS", nama: "Dasar Pengelasan", jp: [8, 0, 0], ruang: ["BLAS"] },
      { kode: "SMW", nama: "Las SMAW", jp: [0, 8, 0], ruang: ["BLAS"] },
      { kode: "GMW", nama: "Las GMAW", jp: [0, 4, 4], ruang: ["BLAS"] },
      { kode: "GTW", nama: "Las GTAW", jp: [0, 0, 8], ruang: ["BLAS"] },
      { kode: "GKL", nama: "Gambar Konstruksi Las", jp: [0, 4, 4] },
      { kode: "ILS", nama: "Inspeksi Las", jp: [0, 0, 4] },
    ],
  },
];

const PILIHAN = "MPL";
/** guru 0: diajarkan oleh guru produktif jurusan masing-masing. */
const UMUM: (MapelSmk & { guru: number; prioritas: Prioritas; durasiIdeal: number })[] = [
  { kode: "PKK", nama: "Projek Kreatif dan Kewirausahaan", jp: [0, 4, 4], guru: 3, prioritas: "TINGGI", durasiIdeal: 4 },
  { kode: "BIN", nama: "Bahasa Indonesia", jp: [4, 3, 3], guru: 4, prioritas: "SEDANG", durasiIdeal: 2 },
  { kode: "MTK", nama: "Matematika", jp: [4, 3, 3], guru: 4, prioritas: "SEDANG", durasiIdeal: 2 },
  { kode: "BIG", nama: "Bahasa Inggris", jp: [4, 3, 3], guru: 4, prioritas: "SEDANG", durasiIdeal: 2 },
  { kode: "PAI", nama: "Pendidikan Agama", jp: [3, 3, 3], guru: 3, prioritas: "SEDANG", durasiIdeal: 3 },
  { kode: "IPS", nama: "Projek IPAS", jp: [3, 0, 0], guru: 1, prioritas: "SEDANG", durasiIdeal: 3 },
  { kode: "INF", nama: "Informatika", jp: [2, 0, 0], guru: 1, prioritas: "SEDANG", durasiIdeal: 2, ruang: KOMPUTER },
  { kode: PILIHAN, nama: "Mapel Pilihan", jp: [0, 2, 2], guru: 0, prioritas: "SEDANG", durasiIdeal: 2 },
  { kode: "PPKN", nama: "Pendidikan Pancasila", jp: [2, 2, 2], guru: 2, prioritas: "RENDAH", durasiIdeal: 2 },
  { kode: "PJOK", nama: "Pendidikan Jasmani", jp: [2, 2, 0], guru: 2, prioritas: "RENDAH", durasiIdeal: 2 },
  { kode: "SEJ", nama: "Sejarah", jp: [2, 2, 0], guru: 2, prioritas: "RENDAH", durasiIdeal: 2 },
  { kode: "SBD", nama: "Seni Budaya", jp: [2, 0, 0], guru: 1, prioritas: "RENDAH", durasiIdeal: 2 },
];

const LAB: DataContoh["lab"] = [
  { kode: "LAB1", nama: "Lab Komputer 1", jurusan: ["RPL"] },
  { kode: "LAB2", nama: "Lab Komputer 2", jurusan: ["RPL"] },
  { kode: "LAB3", nama: "Lab Komputer 3", jurusan: [] },
  { kode: "LAB4", nama: "Lab Komputer 4", jurusan: [] },
  { kode: "BKL1", nama: "Bengkel TKR 1", jurusan: ["TKR"] },
  { kode: "BKL2", nama: "Bengkel TKR 2", jurusan: ["TKR"] },
  { kode: "BLAS", nama: "Bengkel Las", jurusan: ["TPL"] },
  { kode: "RPH", nama: "Ruang Praktik Perhotelan", jurusan: ["PH"] },
];

export function dataSmk(): DataContoh {
  const kelas: DataContoh["kelas"] = TINGKAT.flatMap((tingkat, t) =>
    JURUSAN.flatMap((j) =>
      Array.from({ length: j.rombel[t] }, (_, i) => ({
        nama: `${tingkat} ${j.kode}${Math.max(...j.rombel) > 1 ? ` ${i + 1}` : ""}`,
        tingkat,
        jurusan: j.kode,
      })),
    ),
  );
  const mapel: DataContoh["mapel"] = [
    ...JURUSAN.flatMap((j) => j.mapel.map((m) => ({ ...m, prioritas: "TINGGI" as const, durasiIdeal: 4 }))),
    ...UMUM,
  ].map(({ kode, nama, prioritas, durasiIdeal, ruang }) => ({ kode, nama, prioritas, durasiIdeal, butuhLab: !!ruang, lab: ruang }));

  const guru: DataContoh["guru"] = [];
  const tugas: DataContoh["tugas"] = [];
  /** Tugas dengan JP terbesar dibagikan lebih dulu ke guru yang bebannya paling ringan. */
  const bagikan = (kode: string, nama: string, jumlah: number, daftar: { kelas: string; mapel: string; jp: number }[]) => {
    const tim = Array.from({ length: jumlah }, (_, i) => ({ kode: `${kode}${i + 1}`, nama: `Guru ${nama} ${i + 1}`, targetJp: 0, maxJp: 30 }));
    for (const t of [...daftar].sort((a, b) => b.jp - a.jp)) {
      const g = tim.reduce((a, b) => (b.targetJp < a.targetJp ? b : a));
      g.targetJp += t.jp;
      tugas.push({ guru: g.kode, ...t });
    }
    guru.push(...tim);
  };
  const butuh = (daftar: typeof kelas, m: MapelSmk) =>
    daftar.map((k) => ({ kelas: k.nama, mapel: m.kode, jp: m.jp[TINGKAT.indexOf(k.tingkat as Tingkat)] })).filter((t) => t.jp > 0);

  const pilihan = UMUM.find((m) => m.kode === PILIHAN)!;
  for (const j of JURUSAN) {
    const milik = kelas.filter((k) => k.jurusan === j.kode);
    bagikan(j.kode, j.kode, j.guru, [...j.mapel, pilihan].flatMap((m) => butuh(milik, m)));
  }
  for (const m of UMUM) if (m.guru > 0) bagikan(m.kode, m.nama, m.guru, butuh(kelas, m));

  // Wali kelas diambil dari guru yang mengajar di kelas itu, satu guru satu kelas.
  const terpakai = new Set<string>();
  for (const k of kelas) {
    k.wali = tugas.find((t) => t.kelas === k.nama && !terpakai.has(t.guru))?.guru;
    if (k.wali) terpakai.add(k.wali);
  }
  return { jurusan: JURUSAN.map(({ kode, nama }) => ({ kode, nama })), kelas, lab: LAB, mapel, guru, tugas };
}
