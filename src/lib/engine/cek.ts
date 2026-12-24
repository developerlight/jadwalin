import type { Blok, Masalah, Tugas } from "./types";
import { bagiJp } from "./pecah";
import { Konteks, Papan } from "./papan";
import { NAMA_HARI, jumlahJp, labelPosisi } from "./waktu";

export interface Temuan {
  tingkat: "ERROR" | "PERINGATAN";
  judul: string;
  detail: string;
  tautan?: string;
  /** Terisi bila temuan ini soal beban JP seorang guru. */
  bebanGuruId?: number;
}

/** JP tiap guru harus tepat sama dengan target. Selisih menahan finalisasi, bukan penyusunan draf. */
export function cekTarget(m: Masalah) {
  return m.guru.flatMap((g) => {
    const jp = jumlah(m.tugas, (t) => t.guruId === g.id);
    return jp === g.targetJp ? [] : [{ guru: g, jp, selisih: jp - g.targetJp }];
  });
}

/** Pemeriksaan data sebelum jadwal dibuat. ERROR berarti jadwal tidak mungkin lengkap atau tidak bisa difinalkan. */
export function cekKesiapan(m: Masalah): Temuan[] {
  const ctx = new Konteks(m);
  const hasil: Temuan[] = [];
  const error = (judul: string, detail: string, tautan: string, bebanGuruId?: number) =>
    hasil.push({ tingkat: "ERROR", judul, detail, tautan, bebanGuruId });
  const ingat = (judul: string, detail: string, tautan: string) =>
    hasil.push({ tingkat: "PERINGATAN", judul, detail, tautan });

  if (m.hari.reduce((n, h) => n + jumlahJp(h), 0) === 0) {
    error("Jam sekolah belum diatur", "Aktifkan minimal satu hari dan isi JP di dalamnya.", "/jam-sekolah");
    return hasil;
  }
  if (m.tugas.length === 0) {
    error("Belum ada penugasan", "Tentukan guru, kelas, mapel, dan jumlah JP lebih dulu.", "/penugasan");
    return hasil;
  }

  for (const g of m.guru) {
    const jp = jumlah(m.tugas, (t) => t.guruId === g.id);
    const kap = ctx.kapasitas("GURU", g.id);
    if (jp > g.maxJp) error(`${g.nama} melebihi batas JP`, `Penugasan ${jp} JP, batas maksimal ${g.maxJp} JP.`, "/penugasan", g.id);
    else if (jp !== g.targetJp)
      error(
        `JP ${g.nama} belum sesuai target`,
        `Penugasan ${jp} JP, target ${g.targetJp} JP, ${jp < g.targetJp ? "kurang" : "lebih"} ${Math.abs(jp - g.targetJp)} JP. Jadwal belum bisa difinalkan.`,
        "/penugasan",
        g.id,
      );
    if (jp > kap) error(`Waktu ${g.nama} tidak cukup`, `Butuh ${jp} JP, tersedia ${kap} JP.`, "/guru");
    if (g.maxJpHari && jp > 0) {
      const larang = ctx.terlarang("GURU", g.id);
      const muat = ctx.jpHari.reduce((n, x, h) => {
        let bebas = 0;
        for (let j = 1; j <= x; j++) if (!larang.has(ctx.sel(h, j))) bebas++;
        return n + Math.min(bebas, g.maxJpHari!);
      }, 0);
      if (jp > muat && jp <= kap)
        error(`Batas harian ${g.nama} terlalu kecil`, `Butuh ${jp} JP, batas harian hanya memuat ${muat} JP seminggu.`, "/guru");
    }
  }

  for (const k of m.kelas) {
    const jp = jumlah(m.tugas, (t) => t.kelasId === k.id);
    const kap = ctx.kapasitas("KELAS", k.id);
    if (jp > kap) error(`JP kelas ${k.nama} terlalu banyak`, `Penugasan ${jp} JP, waktu tersedia ${kap} JP.`, "/penugasan");
    else if (jp === 0) ingat(`Kelas ${k.nama} belum punya penugasan`, "Kelas ini tidak akan muncul di jadwal.", "/penugasan");
  }

  // Lab: JP dari penugasan yang hanya bisa memakai himpunan lab tertentu.
  const perHimpunan = new Map<string, { labs: number[]; jp: number }>();
  for (const t of m.tugas) {
    const labs = ctx.labUntuk(t.mapelId, t.kelasId);
    if (labs === null) continue;
    const mapel = ctx.mapel.get(t.mapelId)!;
    const kelas = ctx.kelas.get(t.kelasId)!;
    if (labs.length === 0) {
      error(`Tidak ada lab untuk ${mapel.nama}`, `Tidak ada lab yang mengizinkan kelas ${kelas.nama} memakai mapel ini.`, "/lab");
      continue;
    }
    const kunci = labs.join(",");
    const h = perHimpunan.get(kunci) ?? { labs, jp: 0 };
    h.jp += t.jp;
    perHimpunan.set(kunci, h);
  }
  const himpunan = [...perHimpunan.values()];
  for (const h of himpunan) {
    const jp = himpunan.filter((x) => x.labs.every((l) => h.labs.includes(l))).reduce((n, x) => n + x.jp, 0);
    const kap = h.labs.reduce((n, l) => n + ctx.kapasitas("LAB", l), 0);
    if (jp > kap)
      error(
        `Lab ${h.labs.map((l) => ctx.lab.get(l)!.nama).join(", ")} penuh`,
        `Kebutuhan ${jp} JP seminggu, waktu tersedia ${kap} JP.`,
        "/lab",
      );
  }

  for (const t of m.tugas) {
    const labs = ctx.labUntuk(t.mapelId, t.kelasId);
    if (labs !== null && labs.length === 0) continue;
    const mapel = ctx.mapel.get(t.mapelId)!;
    for (const d of new Set(bagiJp(t.jp, mapel.durasiIdeal))) {
      if (ctx.kandidat({ ...t, durasi: d }).length > 0) continue;
      const nama = `${mapel.nama} ${ctx.kelas.get(t.kelasId)!.nama}`;
      const detail = `Tidak ada ${d} JP berurutan saat guru${labs ? ", kelas, dan lab" : " dan kelas"} sama-sama tersedia.`;
      if (mapel.bolehDipecah && d > 1) ingat(`${nama} akan dipecah`, detail, "/mapel");
      else error(`${nama} tidak punya tempat`, detail, "/mapel");
    }
  }
  return hasil.sort((a, b) => a.tingkat.localeCompare(b.tingkat));
}

function jumlah(tugas: Tugas[], f: (t: Tugas) => boolean): number {
  return tugas.filter(f).reduce((n, t) => n + t.jp, 0);
}

export interface Bentrok {
  blokIds: number[];
  pesan: string;
}

/** Memeriksa seluruh aturan wajib pada jadwal yang tersimpan. */
export function cekBentrok(m: Masalah, bloks: Blok[]): Bentrok[] {
  const ctx = new Konteks(m);
  const hasil: Bentrok[] = [];
  const nama = (b: Blok) =>
    `${ctx.mapel.get(b.mapelId)?.nama ?? "Mapel"} ${ctx.kelas.get(b.kelasId)?.nama ?? ""} (${labelPosisi(b.hari, b.mulai, b.durasi)})`;
  const isi = new Map<string, Blok>();
  const jpHari = new Map<string, Blok[]>();
  const sudah = new Set<string>();

  for (const b of bloks) {
    if (b.hari === null || b.mulai === null) continue;
    const h = ctx.hari.indexOf(b.hari);
    if (h < 0 || b.mulai < 1 || b.mulai + b.durasi - 1 > ctx.jpHari[h]) {
      hasil.push({ blokIds: [b.id], pesan: `${nama(b)} berada di luar jam sekolah.` });
      continue;
    }
    const labs = ctx.labUntuk(b.mapelId, b.kelasId);
    if (labs !== null && (b.labId === null || !labs.includes(b.labId)))
      hasil.push({ blokIds: [b.id], pesan: `${nama(b)} belum memakai lab yang diizinkan.` });

    const sumber: ["GURU" | "KELAS" | "LAB", number, string][] = [
      ["GURU", b.guruId, ctx.guru.get(b.guruId)?.nama ?? "Guru"],
      ["KELAS", b.kelasId, `Kelas ${ctx.kelas.get(b.kelasId)?.nama ?? ""}`],
    ];
    if (b.labId !== null) sumber.push(["LAB", b.labId, ctx.lab.get(b.labId)?.nama ?? "Lab"]);
    for (const [tipe, id, label] of sumber) {
      const larang = ctx.terlarang(tipe, id);
      let terlarang = false;
      for (let j = b.mulai; j < b.mulai + b.durasi; j++) {
        const c = ctx.sel(h, j);
        if (larang.has(c)) terlarang = true;
        const kunci = `${tipe}:${id}:${c}`;
        const lain = isi.get(kunci);
        if (lain) {
          const pasangan = `${tipe}:${lain.id}:${b.id}`;
          if (!sudah.has(pasangan)) {
            sudah.add(pasangan);
            hasil.push({ blokIds: [lain.id, b.id], pesan: `${label} terpakai dua kali: ${nama(lain)} dan ${nama(b)}.` });
          }
        } else isi.set(kunci, b);
      }
      if (terlarang) hasil.push({ blokIds: [b.id], pesan: `${label} tidak tersedia pada jadwal ${nama(b)}.` });
    }
    if (!m.aturan.bolehLewatIstirahat)
      for (let j = b.mulai; j < b.mulai + b.durasi - 1; j++)
        if (ctx.jeda[h].has(j)) {
          hasil.push({ blokIds: [b.id], pesan: `${nama(b)} melewati istirahat.` });
          break;
        }
    const kg = `${b.guruId}:${b.hari}`;
    jpHari.set(kg, [...(jpHari.get(kg) ?? []), b]);
  }
  for (const daftar of jpHari.values()) {
    const g = ctx.guru.get(daftar[0].guruId);
    const jp = daftar.reduce((n, b) => n + b.durasi, 0);
    if (g?.maxJpHari && jp > g.maxJpHari)
      hasil.push({
        blokIds: daftar.map((b) => b.id),
        pesan: `${g.nama} mengajar ${jp} JP pada ${NAMA_HARI[daftar[0].hari!]}, batas hariannya ${g.maxJpHari} JP.`,
      });
  }
  return hasil;
}

/** Selisih antara penugasan saat ini dan isi jadwal. */
export function cekSelisih(m: Masalah, bloks: Blok[]): string[] {
  const ctx = new Konteks(m);
  const hasil: string[] = [];
  const ada = new Map<number, Blok[]>();
  for (const b of bloks) {
    if (b.tugasId === null) {
      hasil.push(`${ctx.mapel.get(b.mapelId)?.nama} ${ctx.kelas.get(b.kelasId)?.nama} sudah dihapus dari penugasan.`);
    } else ada.set(b.tugasId, [...(ada.get(b.tugasId) ?? []), b]);
  }
  for (const t of m.tugas) {
    const isi = ada.get(t.id) ?? [];
    const jp = isi.reduce((n, b) => n + b.durasi, 0);
    const nama = `${ctx.mapel.get(t.mapelId)?.nama} ${ctx.kelas.get(t.kelasId)?.nama}`;
    if (jp !== t.jp) hasil.push(`${nama}: penugasan ${t.jp} JP, di jadwal ${jp} JP.`);
    else if (isi.some((b) => b.guruId !== t.guruId || b.mapelId !== t.mapelId || b.kelasId !== t.kelasId))
      hasil.push(`${nama}: guru, kelas, atau mapel sudah diganti di penugasan.`);
  }
  return hasil;
}

/** Menyamakan isi jadwal dengan penugasan dan jam sekolah terbaru. Posisi yang masih sah dipertahankan. */
export function selaraskan(m: Masalah, bloks: Blok[]): Blok[] {
  const ctx = new Konteks(m);
  let idBaru = Math.min(0, ...bloks.map((b) => b.id)) - 1;
  const hasil: Blok[] = [];
  for (const t of m.tugas) {
    let sisa = t.jp;
    const mapel = ctx.mapel.get(t.mapelId)!;
    const milik = bloks
      .filter((b) => b.tugasId === t.id)
      .sort((a, b) => Number(b.hari !== null) - Number(a.hari !== null) || b.durasi - a.durasi);
    for (const b of milik) {
      if (b.durasi > sisa) continue;
      sisa -= b.durasi;
      const labs = ctx.labUntuk(t.mapelId, t.kelasId);
      const lab = labs === null ? null : b.labId !== null && labs.includes(b.labId) ? b.labId : (labs[0] ?? null);
      const n: Blok = { ...b, guruId: t.guruId, kelasId: t.kelasId, mapelId: t.mapelId, labId: lab };
      if (n.hari !== null && !ctx.kandidat(n).some((p) => p.hari === n.hari && p.mulai === n.mulai && p.labId === n.labId)) {
        n.hari = null;
        n.mulai = null;
        n.terkunci = false;
      }
      hasil.push(n);
    }
    for (const d of bagiJp(sisa, mapel.durasiIdeal)) hasil.push(blokBaru(t, d, idBaru--));
  }
  // Papan melepas blok yang kini saling bentrok.
  return new Papan(ctx, hasil).salin();
}

export function blokBaru(t: Tugas, durasi: number, id: number): Blok {
  return {
    id,
    tugasId: t.id,
    guruId: t.guruId,
    kelasId: t.kelasId,
    mapelId: t.mapelId,
    labId: null,
    durasi,
    hari: null,
    mulai: null,
    terkunci: false,
  };
}

export interface Alasan {
  sebab: string;
  saran: string;
}

/** Menjelaskan mengapa sebuah blok belum mendapat tempat. */
export function alasanBelum(ctx: Konteks, papan: Papan, b: Blok): Alasan {
  const kelas = ctx.kelas.get(b.kelasId)!;
  const guru = ctx.guru.get(b.guruId)!;
  const mapel = ctx.mapel.get(b.mapelId)!;
  const kand = ctx.kandidat(b);
  if (kand.length === 0) {
    const labs = ctx.labUntuk(b.mapelId, b.kelasId);
    if (labs !== null && labs.length === 0)
      return { sebab: `Tidak ada lab yang mengizinkan ${mapel.nama} untuk ${kelas.nama}.`, saran: "Tambahkan izin lab untuk jurusan atau kelas ini." };
    return {
      sebab: `Tidak ada ${b.durasi} JP berurutan saat guru${labs ? ", kelas, dan lab" : " dan kelas"} sama-sama tersedia.`,
      saran: b.durasi > 1 ? "Pecah menjadi pertemuan lebih pendek, atau buka waktu yang ditandai tidak tersedia." : "Buka waktu yang ditandai tidak tersedia.",
    };
  }
  const muat = kand.find((p) => papan.konflik(b, p)?.length === 0);
  if (muat)
    return {
      sebab: `Masih ada tempat kosong, misalnya ${labelPosisi(muat.hari, muat.mulai, b.durasi)}.`,
      saran: "Pilih kartu ini, lalu klik kotak hijau di tabel.",
    };
  const rk = papan.barisKelas(b.kelasId);
  const rg = papan.barisGuru(b.guruId);
  const kosongKelas = rk.filter((v) => v === -1).length;
  if (kosongKelas < b.durasi)
    return {
      sebab: `Kelas ${kelas.nama} hanya punya ${kosongKelas} JP kosong, butuh ${b.durasi} JP.`,
      saran: "Tambah JP di jam sekolah atau kurangi JP penugasan kelas ini.",
    };
  const kosongGuru = rg.filter((v) => v === -1).length;
  if (kosongGuru < b.durasi)
    return {
      sebab: `${guru.nama} hanya punya ${kosongGuru} JP kosong, butuh ${b.durasi} JP.`,
      saran: "Alihkan sebagian penugasan ke guru lain.",
    };
  let guruSibuk = 0;
  let labSibuk = 0;
  for (const p of kand) {
    const h = ctx.hari.indexOf(p.hari);
    const sibuk = (r: Int32Array) => {
      for (let j = p.mulai; j < p.mulai + b.durasi; j++) if (r[ctx.sel(h, j)] !== -1) return true;
      return false;
    };
    if (sibuk(rk)) continue;
    else if (sibuk(rg)) guruSibuk++;
    else labSibuk++;
  }
  if (guruSibuk >= labSibuk && guruSibuk > 0)
    return {
      sebab: `Saat ${kelas.nama} kosong, ${guru.nama} sedang mengajar kelas lain.`,
      saran: "Seret ke jadwal yang diinginkan untuk melihat rekomendasi, atau ganti gurunya.",
    };
  if (labSibuk > 0)
    return mapel.butuhLab
      ? { sebab: `Saat kelas dan guru kosong, lab yang diizinkan sudah terpakai.`, saran: "Izinkan lab lain untuk mapel ini, atau pindahkan pemakai lab yang lain." }
      : { sebab: `Batas JP per hari ${guru.nama} sudah tercapai di hari yang masih kosong.`, saran: "Naikkan batas harian guru, atau pindahkan jadwal guru ini di hari itu." };
  return {
    sebab: `Jam kosong ${kelas.nama} terpisah-pisah, tidak ada ${b.durasi} JP berurutan.`,
    saran: b.durasi > 1 ? "Pecah menjadi pertemuan lebih pendek, atau pindahkan jadwal lain di kelas ini." : "Pindahkan jadwal lain di kelas ini.",
  };
}
