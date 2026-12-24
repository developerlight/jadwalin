import type { Blok, Posisi } from "./types";
import { belah, bagiJp } from "./pecah";
import { BOBOT, Papan } from "./papan";

export type Acak = () => number;

export function acakBerbenih(benih: number): Acak {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Memberi giliran ke proses lain agar server tetap melayani permintaan saat mencari. */
export class Napas {
  private terakhir = Date.now();
  constructor(private readonly sinyal?: AbortSignal) {}
  async jeda() {
    if (Date.now() - this.terakhir < 20) return;
    await new Promise<void>((r) => setTimeout(r, 0));
    this.terakhir = Date.now();
    if (this.sinyal?.aborted) throw new Error("Pencarian dibatalkan");
  }
}

const BOBOT_PRIORITAS = { TINGGI: 3, SEDANG: 2, RENDAH: 1 } as const;

export interface OpsiCari {
  acak: Acak;
  napas: Napas;
  batasWaktu: number; // Date.now() maksimum
  batasIterasi?: number;
  bolehPecah: boolean;
  /** Posisi awal tiap blok. Berpindah dari sini dikenai biayaPindah. */
  asal?: Map<number, Posisi>;
  biayaPindah?: number;
  maju?: (jpBelum: number) => void;
}

/**
 * Iterative forward search: tempatkan blok satu per satu, lepas yang menghalangi,
 * dan simpan susunan terbaik. Mengembalikan true bila semua blok mendapat tempat.
 */
export async function cari(papan: Papan, o: OpsiCari): Promise<Papan> {
  const { acak } = o;
  const ctx = papan.ctx;
  const usir = new Map<number, number>();
  const tunda = new Map<number, number>();
  let terbaik = papan.salin();
  let terbaikJp = papan.jpBelum();
  let macet = 0;
  let iterasi = 0;
  // Juara lintas pemecahan: pemecahan yang tidak menambah JP terjadwal tidak dipakai.
  let juara = { jp: terbaikJp, bloks: terbaik };

  while (papan.belum.size > 0) {
    if (Date.now() > o.batasWaktu || iterasi++ >= (o.batasIterasi ?? Infinity)) break;
    if (iterasi % 16 === 0) await o.napas.jeda();

    const b = pilihBlok(papan, usir, tunda, acak);
    let pilihan: { p: Posisi; konflik: Blok[] } | null = null;
    let min = Infinity;
    const asal = o.asal?.get(b.id);
    for (const p of ctx.kandidat(b)) {
      const konflik = papan.konflik(b, p);
      if (!konflik) continue;
      let biaya = acak() * 2 + BOBOT.lewatJeda * papan.lewatJeda(b, p);
      for (const k of konflik) {
        biaya += 6 + k.durasi * 3 + (usir.get(k.id) ?? 0) * 2;
        const ak = o.asal?.get(k.id);
        if (o.biayaPindah && ak && ak.hari === k.hari && ak.mulai === k.mulai) biaya += o.biayaPindah;
      }
      if (o.biayaPindah && asal && (asal.hari !== p.hari || asal.mulai !== p.mulai)) biaya += o.biayaPindah / 4;
      if (biaya >= min) continue;
      biaya += biayaSekitar(papan, b, p, konflik);
      if (biaya < min) {
        min = biaya;
        pilihan = { p, konflik };
      }
    }
    if (pilihan) {
      for (const k of pilihan.konflik) {
        papan.lepas(k);
        usir.set(k.id, (usir.get(k.id) ?? 0) + 1);
      }
      papan.taruh(b, pilihan.p);
    } else {
      usir.set(b.id, (usir.get(b.id) ?? 0) + 5);
      if (papan.belum.size === 1 && !o.bolehPecah) break;
    }

    const jp = papan.jpBelum();
    if (jp < terbaikJp) {
      terbaikJp = jp;
      terbaik = papan.salin();
      macet = 0;
      if (jp < juara.jp) {
        juara = { jp, bloks: terbaik };
        o.maju?.(jp);
      }
    } else if (++macet > 300 + Math.min(1200, papan.bloks.size * 2)) {
      macet = 0;
      usir.clear();
      if (o.bolehPecah) {
        papan = new Papan(ctx, terbaik);
        // Blok yang terus gagal (misalnya lab melebihi kapasitas) tidak boleh menahan blok lain.
        isiYangMuat(papan, acak);
        for (const id of papan.belum) tunda.set(id, (tunda.get(id) ?? 0) + 1);
        if (papan.jpBelum() < juara.jp) {
          juara = { jp: papan.jpBelum(), bloks: papan.salin() };
          o.maju?.(juara.jp);
        }
        // Pada sekolah besar beberapa blok dipecah sekaligus agar pencarian tidak menunggu satu per satu.
        const kali = Math.max(1, Math.ceil(papan.belum.size / 6));
        for (let n = 0; n < kali; n++) if (!pecahSatu(papan, acak)) break;
        terbaik = papan.salin();
        terbaikJp = papan.jpBelum();
      }
    }
  }
  if (papan.belum.size === 0) return papan;
  const akhir = new Papan(ctx, juara.bloks);
  isiYangMuat(akhir, acak);
  return akhir;
}

/** Menempatkan blok tersisa yang masih mendapat posisi tanpa menggeser apa pun, terpanjang lebih dulu. */
function isiYangMuat(papan: Papan, acak: Acak) {
  const urut = [...papan.belum].map((id) => papan.bloks.get(id)!).sort((a, b) => b.durasi - a.durasi || acak() - 0.5);
  for (const b of urut) {
    let pilihan: Posisi | null = null;
    let min = Infinity;
    for (const p of papan.ctx.kandidat(b)) {
      if (papan.konflik(b, p)?.length !== 0) continue;
      const biaya = acak() + BOBOT.lewatJeda * papan.lewatJeda(b, p) + biayaSekitar(papan, b, p, []);
      if (biaya < min) {
        min = biaya;
        pilihan = p;
      }
    }
    if (pilihan) papan.taruh(b, pilihan);
  }
}

function pilihBlok(papan: Papan, usir: Map<number, number>, tunda: Map<number, number>, acak: Acak): Blok {
  let hasil: Blok | null = null;
  let maks = -Infinity;
  for (const id of papan.belum) {
    const b = papan.bloks.get(id)!;
    const m = papan.ctx.mapel.get(b.mapelId);
    const n = papan.ctx.kandidat(b).length;
    const skor =
      b.durasi * 4 + (m ? BOBOT_PRIORITAS[m.prioritas] * 2 : 0) + 60 / (n + 5) + (usir.get(id) ?? 0) * 0.3 - (tunda.get(id) ?? 0) * 15 + acak() * 4;
    if (skor > maks) {
      maks = skor;
      hasil = b;
    }
  }
  return hasil!;
}

/** Perkiraan mutu posisi: mapel ganda sehari dan celah 1 JP di sekitar blok. */
function biayaSekitar(papan: Papan, b: Blok, p: Posisi, konflik: Blok[]): number {
  const ctx = papan.ctx;
  const h = ctx.hari.indexOf(p.hari);
  const baris = papan.barisKelas(b.kelasId);
  let biaya = 0;
  const isi = (j: number) => (j < 1 || j > ctx.jpHari[h] ? -2 : baris[ctx.sel(h, j)]);
  if (isi(p.mulai - 1) === -1 && isi(p.mulai - 2) !== -1) biaya += 4;
  const akhir = p.mulai + b.durasi;
  if (isi(akhir) === -1 && isi(akhir + 1) !== -1) biaya += 4;
  if (ctx.masalah.aturan.mapelBedaHari) {
    for (const x of papan.bloks.values()) {
      if (x !== b && x.kelasId === b.kelasId && x.mapelId === b.mapelId && x.hari === p.hari && !konflik.includes(x)) {
        biaya += BOBOT.ganda / 2;
        break;
      }
    }
  }
  return biaya;
}

/** Urutan pemecahan: blok panjang yang belum dapat tempat, blok panjang sekelas, lalu 2 menjadi 1+1. */
export function pecahSatu(papan: Papan, acak: Acak): boolean {
  const ctx = papan.ctx;
  const boleh = (b: Blok) => !b.terkunci && b.durasi > 1 && (ctx.mapel.get(b.mapelId)?.bolehDipecah ?? false);
  const belum = [...papan.belum].map((id) => papan.bloks.get(id)!).sort((a, b) => b.durasi - a.durasi || acak() - 0.5);
  const panjang = belum.find((b) => b.durasi >= 4 && boleh(b));
  if (panjang) {
    papan.belahBlok(panjang, belah(panjang.durasi)!);
    return true;
  }
  for (const u of belum.sort(() => acak() - 0.5)) {
    const sekelas = [...papan.bloks.values()].filter(
      (b) => b.hari !== null && b.durasi >= 4 && boleh(b) && (b.kelasId === u.kelasId || b.guruId === u.guruId),
    );
    // Setelah separuh blok panjang dicoba, lanjut ke pemecahan 1 JP agar prioritas tidak habis terpecah.
    if (sekelas.length > 0 && acak() < 0.5) {
      const b = sekelas[Math.floor(acak() * sekelas.length)];
      papan.belahBlok(b, belah(b.durasi)!);
      return true;
    }
    if (boleh(u)) {
      papan.belahBlok(u, belah(u.durasi)!);
      return true;
    }
  }
  return false;
}

/** Merapikan jadwal lengkap: hanya langkah yang tidak menimbulkan bentrok. */
export async function rapikan(
  papan: Papan,
  o: { acak: Acak; napas: Napas; batasWaktu: number; batasPindah?: number; suhuAwal?: number; hanyaMembaik?: boolean },
): Promise<Papan> {
  const { acak } = o;
  const ctx = papan.ctx;
  const bebas = [...papan.bloks.values()].filter((b) => !b.terkunci && b.hari !== null);
  if (bebas.length === 0) return papan;
  const mulaiWaktu = Date.now();
  const total = Math.max(1, o.batasWaktu - mulaiWaktu);
  const suhuAwal = o.suhuAwal ?? 4;
  let biaya = papan.biayaTotal();
  let terbaikBiaya = biaya;
  let terbaik = papan.salin();
  let pindah = 0;
  let suhu = suhuAwal;

  for (let i = 0; ; i++) {
    if (i % 32 === 0) {
      if (Date.now() > o.batasWaktu || terbaikBiaya === 0) break;
      suhu = suhuAwal * (1 - (Date.now() - mulaiWaktu) / total) + 0.05;
      await o.napas.jeda();
    }
    if (o.batasPindah !== undefined && pindah >= o.batasPindah) break;
    const b = bebas[Math.floor(acak() * bebas.length)];
    const kand = ctx.kandidat(b);
    if (kand.length === 0) continue;
    const p = kand[Math.floor(acak() * kand.length)];
    if (p.hari === b.hari && p.mulai === b.mulai && p.labId === b.labId) continue;
    const konflik = papan.konflik(b, p);
    if (!konflik || konflik.length > 2) continue;

    const terlibat = [b, ...konflik];
    const lama = terlibat.map((x) => ({ hari: x.hari!, mulai: x.mulai!, labId: x.labId }));
    const hariTerkait = new Set(lama.map((x) => x.hari).concat(p.hari));
    const hitung = () => {
      let n = 0;
      for (const hr of hariTerkait) {
        const h = ctx.hari.indexOf(hr);
        for (const k of new Set(terlibat.map((x) => x.kelasId))) n += papan.biayaKelas(k, h);
        for (const g of new Set(terlibat.map((x) => x.guruId))) n += papan.biayaGuru(g, h);
      }
      for (const x of terlibat)
        if (x.hari !== null) n += BOBOT.lewatJeda * papan.lewatJeda(x, { hari: x.hari, mulai: x.mulai! });
      return n;
    };

    const sebelum = hitung();
    for (const x of terlibat) papan.lepas(x);
    papan.taruh(b, p);
    let sah = true;
    let geser = lama[0].mulai;
    for (const k of konflik) {
      // Tukar tempat: blok yang tergusur mengisi bekas tempat b.
      const t = ctx
        .kandidat(k)
        .find((q) => q.hari === lama[0].hari && q.mulai === geser && papan.konflik(k, q)?.length === 0);
      if (!t) {
        sah = false;
        break;
      }
      papan.taruh(k, t);
      geser += k.durasi;
    }
    const delta = sah ? hitung() - sebelum : Infinity;
    if (sah && (o.hanyaMembaik ? delta < 0 : delta <= 0 || acak() < Math.exp(-delta / suhu))) {
      biaya += delta;
      pindah++;
      if (biaya < terbaikBiaya) {
        terbaikBiaya = biaya;
        terbaik = papan.salin();
      }
    } else {
      for (const x of terlibat) papan.lepas(x);
      terlibat.forEach((x, n) => papan.taruh(x, lama[n]));
    }
  }
  return new Papan(ctx, terbaik);
}

/** Mencoba mengembalikan penugasan yang terpecah ke pembagian ideal. */
export async function satukanPecahan(
  papan: Papan,
  o: { acak: Acak; napas: Napas; batasWaktu: number; asal?: Map<number, Posisi> },
): Promise<Papan> {
  const ctx = papan.ctx;
  papan.satukanBersebelahan();
  const grup = new Map<number, Blok[]>();
  for (const b of papan.bloks.values()) if (b.tugasId !== null) grup.set(b.tugasId, [...(grup.get(b.tugasId) ?? []), b]);
  const urut = [...grup.entries()].sort(
    (a, b) =>
      BOBOT_PRIORITAS[ctx.mapel.get(b[1][0].mapelId)!.prioritas] - BOBOT_PRIORITAS[ctx.mapel.get(a[1][0].mapelId)!.prioritas],
  );
  for (const [tugasId, isi] of urut) {
    if (Date.now() > o.batasWaktu) break;
    if (isi.some((b) => b.terkunci)) continue;
    const m = ctx.mapel.get(isi[0].mapelId)!;
    const ideal = bagiJp(isi.reduce((n, b) => n + b.durasi, 0), m.durasiIdeal);
    if (isi.length <= ideal.length) continue;
    const coba = new Papan(ctx, papan.salin());
    const milik = [...coba.bloks.values()].filter((b) => b.tugasId === tugasId);
    const contoh = { ...milik[0], durasi: ideal.reduce((a, b) => a + b, 0) };
    for (const x of milik) coba.hapus(x);
    coba.bloks.set(contoh.id, contoh);
    contoh.hari = null;
    contoh.mulai = null;
    coba.belum.add(contoh.id);
    coba.belahBlok(contoh, ideal);
    const hasil = await cari(coba, {
      ...o,
      batasWaktu: Math.min(o.batasWaktu, Date.now() + 1200),
      batasIterasi: 1500,
      bolehPecah: false,
    });
    if (hasil.jpBelum() <= papan.jpBelum()) papan = hasil;
  }
  return papan;
}
