export type TipeSlot = "JP" | "ISTIRAHAT" | "KEGIATAN";
export type Prioritas = "TINGGI" | "SEDANG" | "RENDAH";
export type TipeSumber = "GURU" | "KELAS" | "LAB";

export interface Slot {
  tipe: TipeSlot;
  nama?: string;
  durasi: number; // menit
}

export interface HariWaktu {
  hari: number; // 1 = Senin
  jamMulai: string;
  slots: Slot[];
}

export interface GuruInfo {
  id: number;
  kode: string;
  nama: string;
  targetJp: number;
  maxJp: number;
  maxJpHari: number | null;
}

export interface KelasInfo {
  id: number;
  nama: string;
  tingkat: string;
  jurusanId: number;
}

export interface MapelInfo {
  id: number;
  kode: string;
  nama: string;
  prioritas: Prioritas;
  durasiIdeal: number;
  bolehDipecah: boolean;
  butuhLab: boolean;
  labIds: number[]; // kosong = semua lab yang mengizinkan kelasnya
}

export interface LabInfo {
  id: number;
  kode: string;
  nama: string;
  jurusanIds: number[];
  kelasIds: number[];
}

export interface Tugas {
  id: number;
  guruId: number;
  kelasId: number;
  mapelId: number;
  jp: number;
}

export interface LaranganInfo {
  tipe: TipeSumber;
  refId: number;
  hari: number;
  jpKe: number;
}

/** Seluruh data yang dibutuhkan untuk menyusun dan memeriksa jadwal. */
export interface Masalah {
  hari: HariWaktu[];
  guru: GuruInfo[];
  kelas: KelasInfo[];
  mapel: MapelInfo[];
  lab: LabInfo[];
  tugas: Tugas[];
  larangan: LaranganInfo[];
  aturan: { bolehLewatIstirahat: boolean; mapelBedaHari: boolean };
}

/** Satu pertemuan. hari null berarti belum terjadwal. */
export interface Blok {
  id: number; // negatif untuk blok baru yang belum disimpan
  tugasId: number | null;
  guruId: number;
  kelasId: number;
  mapelId: number;
  labId: number | null;
  durasi: number;
  hari: number | null;
  mulai: number | null;
  terkunci: boolean;
}

export interface Posisi {
  hari: number;
  mulai: number;
  labId: number | null;
}

export interface Perubahan {
  tugasId: number | null;
  kelasId: number;
  guruId: number;
  mapelId: number;
  dari: Blok[];
  ke: Blok[];
}

export interface Skenario {
  kode: "MINIMAL" | "RAPI" | "ALTERNATIF" | "IDEAL";
  bloks: Blok[];
  perubahan: Perubahan[];
  ringkasan: Ringkasan;
}

export interface Ringkasan {
  jpTotal: number;
  jpTerjadwal: number;
  prioritasUtuh: number;
  prioritasTotal: number;
  jamKosongKelas: number;
  jedaGuru: number;
  mapelGandaSehari: number;
}
