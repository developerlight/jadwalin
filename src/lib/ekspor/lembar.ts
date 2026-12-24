import {
  NAMA_HARI,
  hitungSlot,
  jedaTertutup,
  rentangJam,
  susunKisi,
  type Blok,
  type Masalah,
  type Prioritas,
} from "@/lib/engine";

export const JENIS_EKSPOR = ["sekolah", "kelas", "guru", "lab"] as const;
export type JenisEkspor = (typeof JENIS_EKSPOR)[number];

export interface Sel {
  teks: string[];
  rowSpan?: number;
  colSpan?: number;
  gaya: "BLOK" | "JEDA" | "KOSONG" | "TUTUP" | "LABEL";
  prioritas?: Prioritas;
}

/** Sel null berarti tertutup oleh rowSpan atau colSpan sel lain. */
export interface Lembar {
  nama: string;
  judul: string;
  keterangan: string[];
  kepala: string[];
  baris: (Sel | null)[][];
  legenda?: { judul: string; isi: [string, string][] }[];
  lebar: boolean; // kertas A3
}

export interface Pengesah {
  jabatan: string;
  nama: string;
  nip: string;
}

export interface Dokumen {
  sekolah: string;
  alamat: string;
  subjudul: string;
  kota: string;
  tanggal: string;
  draf: boolean;
  pengesah: Pengesah[];
  lembar: Lembar[];
}

const MAKS_KELAS_PER_LEMBAR = 14;

export function susunLembar(m: Masalah, bloks: Blok[], jenis: JenisEkspor, refId?: number): Lembar[] {
  const terisi = bloks.filter((b) => b.hari !== null);
  if (jenis === "sekolah") return lembarSekolah(m, terisi);
  const kunci = ({ guru: "guruId", kelas: "kelasId", lab: "labId" } as const)[jenis];
  return m[jenis]
    .filter((x) => (refId ? x.id === refId : terisi.some((b) => b[kunci] === x.id)))
    .map((x) => lembarMingguan(m, terisi.filter((b) => b[kunci] === x.id), jenis, x));
}

function lembarMingguan(m: Masalah, bloks: Blok[], jenis: "guru" | "kelas" | "lab", x: { id: number; nama: string }): Lembar {
  const mapel = new Map(m.mapel.map((v) => [v.id, v]));
  const guru = new Map(m.guru.map((v) => [v.id, v]));
  const kelas = new Map(m.kelas.map((v) => [v.id, v]));
  const lab = new Map(m.lab.map((v) => [v.id, v]));
  const baris = susunKisi(m.hari, bloks).map((r): (Sel | null)[] => {
    if (r.tipe === "JEDA")
      return [
        { teks: [""], gaya: "LABEL" },
        ...r.sel.map((s, d): Sel | null =>
          s
            ? { teks: [`${s.nama} ${s.jam}`], gaya: "JEDA" }
            : jedaTertutup(m.hari[d], bloks, r.setelah)
              ? null
              : { teks: [""], gaya: "TUTUP" },
        ),
      ];
    return [
      { teks: [String(r.jp)], gaya: "LABEL" },
      ...r.sel.map((s, d): Sel | null => {
        if (s.jenis === "LANJUT") return null;
        if (s.jenis !== "BLOK") return { teks: [""], gaya: s.jenis };
        const b = s.blok;
        const baris = [mapel.get(b.mapelId)?.nama ?? ""];
        if (jenis !== "kelas") baris.push(kelas.get(b.kelasId)?.nama ?? "");
        if (jenis !== "guru") baris.push(guru.get(b.guruId)?.nama ?? "");
        const ruang = jenis !== "lab" && b.labId !== null ? `, ${lab.get(b.labId)?.nama ?? ""}` : "";
        baris.push(rentangJam(m.hari[d], s.mulai, s.durasi) + ruang);
        return { teks: baris, gaya: "BLOK", rowSpan: s.rentang, prioritas: mapel.get(b.mapelId)?.prioritas };
      }),
    ];
  });
  const jp = bloks.reduce((n, b) => n + b.durasi, 0);
  const label = { guru: "Guru", kelas: "Kelas", lab: "Laboratorium" }[jenis];
  return {
    nama: x.nama,
    judul: `Jadwal ${label} ${x.nama}`,
    keterangan: [`Total ${jp} JP per minggu`],
    kepala: ["JP", ...m.hari.map((h) => NAMA_HARI[h.hari])],
    baris,
    lebar: false,
  };
}

function lembarSekolah(m: Masalah, bloks: Blok[]): Lembar[] {
  const mapel = new Map(m.mapel.map((v) => [v.id, v]));
  const guru = new Map(m.guru.map((v) => [v.id, v]));
  const lab = new Map(m.lab.map((v) => [v.id, v]));
  const kelas = m.kelas.filter((k) => bloks.some((b) => b.kelasId === k.id));
  const hasil: Lembar[] = [];
  const banyak = Math.ceil(kelas.length / MAKS_KELAS_PER_LEMBAR);
  for (let n = 0; n < banyak; n++) {
    const kolom = kelas.slice(n * MAKS_KELAS_PER_LEMBAR, (n + 1) * MAKS_KELAS_PER_LEMBAR);
    const baris: (Sel | null)[][] = [];
    for (const h of m.hari) {
      const slot = hitungSlot(h);
      slot.forEach((s, i) => {
        const r: (Sel | null)[] = [
          i === 0 ? { teks: [NAMA_HARI[h.hari]], gaya: "LABEL", rowSpan: slot.length } : null,
          { teks: [s.jpKe === null ? "" : String(s.jpKe)], gaya: "LABEL" },
          { teks: [`${s.mulai}-${s.selesai}`], gaya: "LABEL" },
        ];
        if (s.jpKe === null) {
          r.push({ teks: [s.nama || (s.tipe === "ISTIRAHAT" ? "Istirahat" : "Kegiatan")], gaya: "JEDA", colSpan: kolom.length });
          for (let k = 1; k < kolom.length; k++) r.push(null);
        } else {
          for (const k of kolom) {
            const b = bloks.find((x) => x.kelasId === k.id && x.hari === h.hari && x.mulai! <= s.jpKe! && s.jpKe! < x.mulai! + x.durasi);
            if (!b) {
              r.push({ teks: [""], gaya: "KOSONG" });
              continue;
            }
            if (b.mulai! < s.jpKe! && slot[i - 1]?.jpKe !== null) {
              r.push(null);
              continue;
            }
            let rentang = 1;
            while (s.jpKe! + rentang < b.mulai! + b.durasi && slot[i + rentang]?.jpKe !== null) rentang++;
            r.push({
              teks: [
                mapel.get(b.mapelId)?.kode ?? "",
                [guru.get(b.guruId)?.kode, b.labId !== null ? lab.get(b.labId)?.kode : null].filter(Boolean).join(" / "),
              ],
              gaya: "BLOK",
              rowSpan: rentang,
              prioritas: mapel.get(b.mapelId)?.prioritas,
            });
          }
        }
        baris.push(r);
      });
    }
    const pakai = (id: "guruId" | "mapelId" | "labId", x: number) =>
      bloks.some((b) => b[id] === x && kolom.some((k) => k.id === b.kelasId));
    hasil.push({
      nama: banyak > 1 ? `Sekolah ${n + 1}` : "Sekolah",
      judul: "Jadwal Pelajaran",
      keterangan: banyak > 1 ? [`Kelas ${kolom[0].nama} sampai ${kolom[kolom.length - 1].nama}`] : [],
      kepala: ["Hari", "JP", "Jam", ...kolom.map((k) => k.nama)],
      baris,
      legenda: [
        { judul: "Kode mapel", isi: m.mapel.filter((x) => pakai("mapelId", x.id)).map((x) => [x.kode, x.nama]) },
        { judul: "Kode guru", isi: m.guru.filter((x) => pakai("guruId", x.id)).map((x) => [x.kode, x.nama]) },
        { judul: "Kode lab", isi: m.lab.filter((x) => pakai("labId", x.id)).map((x) => [x.kode, x.nama]) },
      ],
      lebar: true,
    });
  }
  return hasil;
}

export const WARNA_PRIORITAS: Record<Prioritas, string> = { TINGGI: "CFE5DA", SEDANG: "E3EAF3", RENDAH: "F3F1EA" };
export const WARNA_KEPALA = "1F5C4A";
export const WARNA_JEDA = "FBF0CF";
export const WARNA_TUTUP = "ECECEC";
