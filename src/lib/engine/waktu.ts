import type { HariWaktu, Slot } from "./types";

export const NAMA_HARI = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function keMenit(jam: string): number {
  const [h, m] = jam.split(":").map(Number);
  return h * 60 + m;
}

export function keJam(menit: number): string {
  const h = Math.floor(menit / 60) % 24;
  return `${String(h).padStart(2, "0")}.${String(menit % 60).padStart(2, "0")}`;
}

export interface SlotTerhitung extends Slot {
  jpKe: number | null;
  mulai: string;
  selesai: string;
}

/** Menghitung nomor JP dan jam mulai-selesai tiap baris dalam satu hari. */
export function hitungSlot(hari: Pick<HariWaktu, "jamMulai" | "slots">): SlotTerhitung[] {
  let t = keMenit(hari.jamMulai);
  let jp = 0;
  return hari.slots.map((s) => {
    const mulai = keJam(t);
    t += s.durasi;
    return { ...s, jpKe: s.tipe === "JP" ? ++jp : null, mulai, selesai: keJam(t) };
  });
}

export function jumlahJp(hari: Pick<HariWaktu, "slots">): number {
  return hari.slots.filter((s) => s.tipe === "JP").length;
}

/** Nomor JP yang diikuti istirahat atau kegiatan sebelum JP berikutnya. */
export function jedaSetelah(hari: Pick<HariWaktu, "slots">): Set<number> {
  const hasil = new Set<number>();
  let jp = 0;
  for (const s of hari.slots) {
    if (s.tipe === "JP") jp++;
    else if (jp > 0) hasil.add(jp);
  }
  hasil.delete(jp);
  return hasil;
}

export function rentangJam(hari: HariWaktu, mulai: number, durasi: number): string {
  const jp = hitungSlot(hari).filter((s) => s.jpKe !== null);
  const awal = jp[mulai - 1];
  const akhir = jp[mulai + durasi - 2];
  return awal && akhir ? `${awal.mulai}-${akhir.selesai}` : "";
}

export function labelJp(mulai: number, durasi: number): string {
  return durasi === 1 ? `JP ${mulai}` : `JP ${mulai}-${mulai + durasi - 1}`;
}

export function labelPosisi(hari: number | null, mulai: number | null, durasi: number): string {
  if (hari === null || mulai === null) return "Belum terjadwal";
  return `${NAMA_HARI[hari]} ${labelJp(mulai, durasi)}`;
}
