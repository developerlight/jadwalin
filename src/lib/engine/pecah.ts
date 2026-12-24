/**
 * Membagi JP mingguan menjadi pertemuan.
 * Sisa 1 JP digabung ulang (5 menjadi 3+2, bukan 4+1) selama durasi ideal minimal 3.
 */
export function bagiJp(jp: number, ideal: number, bolehDipecah = true): number[] {
  if (jp <= 0) return [];
  if (jp <= ideal || (!bolehDipecah && ideal <= 1)) return [jp];
  const hasil: number[] = Array(Math.floor(jp / ideal)).fill(ideal);
  const sisa = jp % ideal;
  if (sisa === 1 && ideal >= 3) {
    hasil[hasil.length - 1] = ideal - 1;
    hasil.push(2);
  } else if (sisa > 0) {
    hasil.push(sisa);
  }
  return hasil;
}

/** Membelah satu pertemuan menjadi dua, menghindari pecahan 1 JP bila bisa. */
export function belah(durasi: number): [number, number] | null {
  if (durasi < 2) return null;
  if (durasi === 2) return [1, 1];
  if (durasi === 3) return [2, 1];
  const kanan = 2 * Math.floor(durasi / 4);
  return [durasi - kanan, kanan];
}
