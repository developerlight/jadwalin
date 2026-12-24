import type { Blok, Masalah } from "./types";
import { blokBaru } from "./cek";
import { bagiJp } from "./pecah";
import { Konteks, Papan } from "./papan";
import { Napas, acakBerbenih, cari, rapikan, satukanPecahan, type Acak } from "./pencarian";

export interface OpsiSusun {
  detik: number;
  benih?: number;
  /** Blok terkunci dari jadwal sebelumnya yang harus dipertahankan. */
  terkunci?: Blok[];
  sinyal?: AbortSignal;
  maju?: (info: { tahap: "MENYUSUN" | "MERAPIKAN"; jpTerjadwal: number; jpTotal: number }) => void;
}

/** Menyusun jadwal satu minggu dari penugasan. */
export async function susunJadwal(m: Masalah, o: OpsiSusun): Promise<Blok[]> {
  const ctx = new Konteks(m);
  const acak = acakBerbenih(o.benih ?? 1);
  const napas = new Napas(o.sinyal);
  const mulai = Date.now();
  const akhir = mulai + o.detik * 1000;

  const awal: Blok[] = [];
  let id = Math.min(0, ...(o.terkunci ?? []).map((b) => b.id)) - 1;
  for (const t of m.tugas) {
    const tetap = (o.terkunci ?? []).filter(
      (b) => b.tugasId === t.id && b.guruId === t.guruId && b.kelasId === t.kelasId && b.mapelId === t.mapelId,
    );
    const jpTetap = tetap.reduce((n, b) => n + b.durasi, 0);
    if (jpTetap <= t.jp) awal.push(...tetap.map((b) => ({ ...b, terkunci: true })));
    const ideal = ctx.mapel.get(t.mapelId)!.durasiIdeal;
    for (const d of bagiJp(jpTetap <= t.jp ? t.jp - jpTetap : t.jp, ideal)) awal.push(blokBaru(t, d, id--));
  }
  let papan = new Papan(ctx, awal);
  siapkanGanjil(papan, acak);

  const jpTotal = awal.reduce((n, b) => n + b.durasi, 0);
  let jpTerjadwal = 0;
  const lapor = (tahap: "MENYUSUN" | "MERAPIKAN") => o.maju?.({ tahap, jpTerjadwal, jpTotal });
  lapor("MENYUSUN");

  papan = await cari(papan, {
    acak,
    napas,
    batasWaktu: mulai + o.detik * 750,
    bolehPecah: true,
    maju: (belum) => {
      jpTerjadwal = jpTotal - belum;
      lapor("MENYUSUN");
    },
  });
  jpTerjadwal = jpTotal - papan.jpBelum();
  lapor("MERAPIKAN");
  papan = await satukanPecahan(papan, { acak, napas, batasWaktu: Date.now() + (akhir - Date.now()) * 0.5 });
  papan = await rapikan(papan, { acak, napas, batasWaktu: akhir });
  papan.satukanBersebelahan();
  return papan.salin();
}

/**
 * Kelas yang hampir penuh pada hari ber-JP ganjil membutuhkan pertemuan berdurasi ganjil.
 * Tanpa itu jadwal mustahil lengkap, jadi mapel 2 JP berprioritas rendah dipecah sejak awal.
 */
function siapkanGanjil(papan: Papan, acak: Acak) {
  const ctx = papan.ctx;
  const urutan = { RENDAH: 0, SEDANG: 1, TINGGI: 2 } as const;
  for (const k of ctx.kelas.keys()) {
    const milik = [...papan.bloks.values()].filter((b) => b.kelasId === k);
    const larang = ctx.terlarang("KELAS", k);
    let kapasitas = 0;
    let hariGanjil = 0;
    ctx.jpHari.forEach((n, h) => {
      let c = 0;
      for (let j = 1; j <= n; j++) if (!larang.has(ctx.sel(h, j))) c++;
      kapasitas += c;
      hariGanjil += c % 2;
    });
    const longgar = kapasitas - milik.reduce((n, b) => n + b.durasi, 0);
    const ganjil = milik.filter((b) => b.durasi % 2 === 1).length;
    let kurang = Math.ceil((hariGanjil - ganjil - longgar) / 2);
    const calon = milik
      .filter((b) => !b.terkunci && b.durasi === 2 && ctx.mapel.get(b.mapelId)!.bolehDipecah)
      .sort((a, b) => urutan[ctx.mapel.get(a.mapelId)!.prioritas] - urutan[ctx.mapel.get(b.mapelId)!.prioritas] || acak() - 0.5);
    while (kurang-- > 0 && calon.length > 0) papan.belahBlok(calon.shift()!, [1, 1]);
  }
}
