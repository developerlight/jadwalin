import type { Blok, Masalah, Perubahan, Posisi, Skenario } from "./types";
import { Konteks, Papan } from "./papan";
import { Napas, acakBerbenih, cari, rapikan, satukanPecahan } from "./pencarian";
import { labelPosisi } from "./waktu";

export type StatusTujuan = "ASAL" | "KOSONG" | "TERISI" | "TIDAK_BISA";

export interface Tujuan {
  status: StatusTujuan;
  labId: number | null;
  terdampak: Blok[];
}

/** Menilai satu posisi tujuan. Lab dipilih otomatis bila lab asal tidak bisa dipakai. */
export function nilaiTujuan(papan: Papan, blokId: number, hari: number, mulai: number, labId?: number | null): Tujuan {
  const b = papan.bloks.get(blokId)!;
  const kand = papan.ctx
    .kandidat(b)
    .filter((p) => p.hari === hari && p.mulai === mulai && (labId === undefined || p.labId === labId));
  let hasil: Tujuan = { status: "TIDAK_BISA", labId: b.labId, terdampak: [] };
  for (const p of kand.sort((x, y) => Number(y.labId === b.labId) - Number(x.labId === b.labId))) {
    const konflik = papan.konflik(b, p);
    if (!konflik) continue;
    if (konflik.length === 0) {
      const asal = b.hari === hari && b.mulai === mulai && b.labId === p.labId;
      // Lab asal dipertahankan; pindah lab di posisi yang sama hanya bila lab diminta.
      return { status: asal ? "ASAL" : "KOSONG", labId: p.labId, terdampak: [] };
    }
    const [k] = konflik;
    if (konflik.length === 1 && b.tugasId !== null && k.tugasId === b.tugasId && k.mulai === mulai && k.durasi === b.durasi)
      return { status: "ASAL", labId: k.labId, terdampak: [] };
    if (hasil.status === "TIDAK_BISA" || konflik.length < hasil.terdampak.length)
      hasil = { status: "TERISI", labId: p.labId, terdampak: konflik };
  }
  return hasil;
}

/** Membandingkan dua susunan per penugasan. Blok yang posisinya sama tidak dilaporkan. */
export function bandingkan(lama: Blok[], baru: Blok[]): Perubahan[] {
  const kunci = (b: Blok) => `${b.hari}|${b.mulai}|${b.durasi}|${b.labId}`;
  const grup = (b: Blok) => (b.tugasId !== null ? `t${b.tugasId}` : `b${b.id}`);
  const semua = new Map<string, { a: Blok[]; b: Blok[] }>();
  const ambil = (k: string) => {
    if (!semua.has(k)) semua.set(k, { a: [], b: [] });
    return semua.get(k)!;
  };
  for (const b of lama) ambil(grup(b)).a.push(b);
  for (const b of baru) ambil(grup(b)).b.push(b);
  const hasil: Perubahan[] = [];
  for (const { a, b } of semua.values()) {
    const sisa = [...b];
    const dari: Blok[] = [];
    for (const x of a) {
      const i = sisa.findIndex((y) => kunci(y) === kunci(x));
      if (i >= 0) sisa.splice(i, 1);
      else dari.push(x);
    }
    if (dari.length === 0 && sisa.length === 0) continue;
    const c = a[0] ?? b[0];
    const urut = (x: Blok, y: Blok) => (x.hari ?? 9) - (y.hari ?? 9) || (x.mulai ?? 0) - (y.mulai ?? 0);
    hasil.push({
      tugasId: c.tugasId,
      kelasId: c.kelasId,
      guruId: c.guruId,
      mapelId: c.mapelId,
      dari: dari.sort(urut),
      ke: sisa.sort(urut),
    });
  }
  return hasil;
}

export function teksPosisi(bloks: Blok[]): string {
  return bloks.map((b) => labelPosisi(b.hari, b.mulai, b.durasi)).join(" dan ");
}

export interface HasilSkenario {
  langsung: Blok[] | null;
  skenario: Skenario[];
  alasan?: string;
}

/** Menyusun maksimal tiga rekomendasi agar satu blok bisa pindah ke tujuan yang diminta. */
export async function cariSkenario(
  m: Masalah,
  bloks: Blok[],
  minta: { blokId: number; hari: number; mulai: number; labId?: number | null },
  o: { detik?: number; benih?: number; sinyal?: AbortSignal } = {},
): Promise<HasilSkenario> {
  const ctx = new Konteks(m);
  const dasar = new Papan(ctx, bloks);
  const awal = dasar.salin();
  const jpBelumAwal = dasar.jpBelum() - (dasar.belum.has(minta.blokId) ? dasar.bloks.get(minta.blokId)!.durasi : 0);
  const tujuan = nilaiTujuan(dasar, minta.blokId, minta.hari, minta.mulai, minta.labId);
  if (tujuan.status === "TIDAK_BISA" || tujuan.status === "ASAL")
    return {
      langsung: null,
      skenario: [],
      alasan:
        tujuan.status === "ASAL"
          ? "Posisi itu sudah berisi mapel, guru, dan kelas yang sama."
          : "Posisi itu tidak bisa dipakai: guru, kelas, atau lab tidak tersedia, atau terhalang jadwal terkunci.",
    };

  const target: Posisi = { hari: minta.hari, mulai: minta.mulai, labId: tujuan.labId };
  if (tujuan.status === "KOSONG") {
    const b = dasar.bloks.get(minta.blokId)!;
    dasar.lepas(b);
    dasar.taruh(b, target);
    return { langsung: dasar.salin(), skenario: [] };
  }

  const asal = new Map<number, Posisi>();
  for (const b of awal) if (b.hari !== null) asal.set(b.id, { hari: b.hari, mulai: b.mulai!, labId: b.labId });
  const terkunciAsal = new Set(awal.filter((b) => b.terkunci).map((b) => b.id));
  const napas = new Napas(o.sinyal);
  const detik = o.detik ?? 5;
  const benih = o.benih ?? 1;

  // Blok yang memang belum terjadwal disisihkan, agar pencarian fokus pada blok yang tergusur.
  const sisih = awal.filter((b) => b.hari === null && b.id !== minta.blokId);
  const mulaiDari = () => {
    const p = new Papan(ctx, awal.filter((b) => !sisih.includes(b)));
    const b = p.bloks.get(minta.blokId)!;
    for (const k of p.konflik(b, target)!) p.lepas(k);
    p.lepas(b);
    p.taruh(b, target);
    b.terkunci = true;
    return p;
  };
  const selesai = (p: Papan): Blok[] => [
    ...p.salin().map((b) => ({ ...b, terkunci: terkunciAsal.has(b.id) })),
    ...sisih.map((b) => ({ ...b })),
  ];

  type Calon = { bloks: Blok[]; perubahan: Perubahan[]; biaya: number; pecahan: number };
  const nilai = (hasil: Blok[]): Calon => {
    const p = new Papan(ctx, hasil);
    return { bloks: hasil, perubahan: bandingkan(awal, hasil), biaya: p.biayaTotal(), pecahan: p.pecahan() };
  };
  const calon: Calon[] = [];

  // Banyak percobaan singkat. Pemecahan blok baru dicoba bila cara biasa tidak menemukan hasil.
  const kumpulkan = async (biayaPindah: number, waktu: number, bolehPecah: boolean) => {
    const batas = Date.now() + waktu;
    for (let i = 0; i < 40 && Date.now() < batas; i++) {
      const p = await cari(mulaiDari(), {
        acak: acakBerbenih(benih * 1000 + i + biayaPindah),
        napas,
        batasWaktu: batas,
        batasIterasi: bolehPecah ? Infinity : 600,
        bolehPecah,
        asal,
        biayaPindah,
      });
      if (p.belum.size > 0) continue;
      const c = nilai(selesai(p));
      if (c.perubahan.length > 0) calon.push(c);
    }
  };
  await kumpulkan(40, detik * 200, false);
  await kumpulkan(8, detik * 150, false);
  if (calon.length === 0) await kumpulkan(20, detik * 300, true);
  if (calon.length === 0)
    return {
      langsung: null,
      skenario: [],
      alasan: "Tidak ada susunan tanpa bentrok untuk posisi ini. Coba hari atau jam lain, atau buka kunci jadwal yang menghalangi.",
    };

  const sidik = (c: Calon) =>
    c.bloks
      .map((b) => `${b.kelasId}:${b.guruId}:${b.mapelId}:${b.hari}:${b.mulai}:${b.durasi}:${b.labId}`)
      .sort()
      .join(";");
  const urutMinimal = (a: Calon, b: Calon) =>
    a.perubahan.length - b.perubahan.length || a.pecahan - b.pecahan || a.biaya - b.biaya;
  const minimal = [...calon].sort(urutMinimal)[0];

  // Lanjutkan dari hasil minimal dengan langkah yang memperbaiki susunan saja.
  const lanjut = async (dari: Calon, batasPindah: number | undefined, waktu: number) => {
    const p = new Papan(ctx, dari.bloks.filter((b) => !sisih.some((s) => s.id === b.id)));
    p.bloks.get(minta.blokId)!.terkunci = true;
    let q = p;
    if (batasPindah === undefined)
      q = await satukanPecahan(q, { acak: acakBerbenih(benih + 3), napas, batasWaktu: Date.now() + waktu / 2 });
    q = await rapikan(q, { acak: acakBerbenih(benih + 7), napas, batasWaktu: Date.now() + waktu, batasPindah, hanyaMembaik: true });
    return nilai(selesai(q));
  };
  const mutu = (c: Calon) => c.pecahan * 10 + c.biaya;
  const lebihBaik = [await lanjut(minimal, 3, detik * 150), ...calon]
    .filter((c) => mutu(c) < mutu(minimal) && c.perubahan.length > minimal.perubahan.length)
    .sort((a, b) => mutu(a) + a.perubahan.length * 2 - (mutu(b) + b.perubahan.length * 2))[0];
  const lain = calon.filter((c) => sidik(c) !== sidik(minimal)).sort(urutMinimal)[0];
  const ideal = await lanjut(minimal, undefined, detik * 200);

  const hasil: Skenario[] = [];
  const terlihat = new Set<string>();
  for (const [kode, c] of [
    ["MINIMAL", minimal],
    lebihBaik ? (["RAPI", lebihBaik] as const) : (["ALTERNATIF", lain] as const),
    ["IDEAL", ideal],
  ] as const) {
    if (!c || terlihat.has(sidik(c))) continue;
    const papan = new Papan(ctx, c.bloks);
    if (papan.jpBelum() > jpBelumAwal) continue;
    // Penataan luas hanya ditawarkan bila memang lebih baik dari perubahan minimal.
    if (kode === "IDEAL" && mutu(c) >= mutu(minimal)) continue;
    terlihat.add(sidik(c));
    hasil.push({ kode, bloks: c.bloks, perubahan: c.perubahan, ringkasan: papan.ringkasan() });
  }
  return { langsung: null, skenario: hasil };
}
