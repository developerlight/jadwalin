import type { Blok, GuruInfo, KelasInfo, LabInfo, MapelInfo, Masalah, Posisi, Ringkasan } from "./types";
import { bagiJp } from "./pecah";
import { jedaSetelah, jumlahJp } from "./waktu";

const KOSONG = -1;
const TERLARANG = -2;

export const BOBOT = { ganda: 25, kosongKelas: 4, lewatJeda: 2, jedaGuru: 1 };

/** Data turunan yang tidak berubah selama pencarian. */
export class Konteks {
  readonly hari: number[];
  readonly jpHari: number[];
  readonly jeda: Set<number>[];
  readonly lebar: number;
  readonly guru: Map<number, GuruInfo>;
  readonly kelas: Map<number, KelasInfo>;
  readonly mapel: Map<number, MapelInfo>;
  readonly lab: Map<number, LabInfo>;
  private readonly larangan = new Map<string, Set<number>>();
  private readonly cache = new Map<string, Posisi[]>();

  constructor(readonly masalah: Masalah) {
    const hari = [...masalah.hari].sort((a, b) => a.hari - b.hari);
    this.hari = hari.map((h) => h.hari);
    this.jpHari = hari.map(jumlahJp);
    this.jeda = hari.map(jedaSetelah);
    this.lebar = Math.max(1, ...this.jpHari);
    this.guru = new Map(masalah.guru.map((x) => [x.id, x]));
    this.kelas = new Map(masalah.kelas.map((x) => [x.id, x]));
    this.mapel = new Map(masalah.mapel.map((x) => [x.id, x]));
    this.lab = new Map(masalah.lab.map((x) => [x.id, x]));
    for (const l of masalah.larangan) {
      const h = this.hari.indexOf(l.hari);
      if (h < 0 || l.jpKe > this.jpHari[h]) continue;
      const k = `${l.tipe}:${l.refId}`;
      if (!this.larangan.has(k)) this.larangan.set(k, new Set());
      this.larangan.get(k)!.add(this.sel(h, l.jpKe));
    }
  }

  sel(h: number, jp: number): number {
    return h * this.lebar + jp - 1;
  }

  get jumlahSel(): number {
    return this.hari.length * this.lebar;
  }

  terlarang(tipe: "GURU" | "KELAS" | "LAB", id: number): Set<number> {
    return this.larangan.get(`${tipe}:${id}`) ?? new Set();
  }

  /** JP yang bisa dipakai dalam seminggu. */
  kapasitas(tipe: "GURU" | "KELAS" | "LAB", id: number): number {
    return this.jpHari.reduce((a, b) => a + b, 0) - this.terlarang(tipe, id).size;
  }

  /** Lab yang diizinkan untuk pasangan mapel dan kelas. null berarti tidak butuh lab. */
  labUntuk(mapelId: number, kelasId: number): number[] | null {
    const m = this.mapel.get(mapelId);
    const k = this.kelas.get(kelasId);
    if (!m || !k || !m.butuhLab) return null;
    return this.masalah.lab
      .filter((l) => m.labIds.length === 0 || m.labIds.includes(l.id))
      .filter(
        (l) =>
          (l.jurusanIds.length === 0 && l.kelasIds.length === 0) ||
          l.kelasIds.includes(k.id) ||
          l.jurusanIds.includes(k.jurusanId),
      )
      .map((l) => l.id);
  }

  /** Semua posisi yang sah tanpa melihat jadwal lain. */
  kandidat(b: Pick<Blok, "guruId" | "kelasId" | "mapelId" | "durasi">): Posisi[] {
    const kunci = `${b.guruId}|${b.kelasId}|${b.mapelId}|${b.durasi}`;
    const ada = this.cache.get(kunci);
    if (ada) return ada;
    const hasil: Posisi[] = [];
    const lg = this.terlarang("GURU", b.guruId);
    const lk = this.terlarang("KELAS", b.kelasId);
    const labs = this.labUntuk(b.mapelId, b.kelasId);
    const maxHari = this.guru.get(b.guruId)?.maxJpHari ?? Infinity;
    if (b.durasi <= maxHari) {
      for (let h = 0; h < this.hari.length; h++) {
        for (let s = 1; s + b.durasi - 1 <= this.jpHari[h]; s++) {
          let sah = true;
          for (let j = s; j < s + b.durasi && sah; j++) {
            const c = this.sel(h, j);
            if (lg.has(c) || lk.has(c)) sah = false;
            if (!this.masalah.aturan.bolehLewatIstirahat && j < s + b.durasi - 1 && this.jeda[h].has(j)) sah = false;
          }
          if (!sah) continue;
          if (labs === null) hasil.push({ hari: this.hari[h], mulai: s, labId: null });
          else
            for (const l of labs) {
              const ll = this.terlarang("LAB", l);
              let bebas = true;
              for (let j = s; j < s + b.durasi; j++) if (ll.has(this.sel(h, j))) bebas = false;
              if (bebas) hasil.push({ hari: this.hari[h], mulai: s, labId: l });
            }
        }
      }
    }
    this.cache.set(kunci, hasil);
    return hasil;
  }
}

/** Papan jadwal yang bisa diubah, dengan pencatatan slot terpakai. */
export class Papan {
  bloks = new Map<number, Blok>();
  belum = new Set<number>();
  private guru = new Map<number, Int32Array>();
  private kelas = new Map<number, Int32Array>();
  private lab = new Map<number, Int32Array>();
  private idBaru: number;

  constructor(readonly ctx: Konteks, bloks: Blok[]) {
    this.idBaru = Math.min(0, ...bloks.map((b) => b.id)) - 1;
    for (const asal of bloks) {
      const b = { ...asal };
      this.bloks.set(b.id, b);
      const { hari, mulai, labId } = b;
      b.hari = null;
      b.mulai = null;
      this.belum.add(b.id);
      if (hari === null || mulai === null) continue;
      const p = { hari, mulai, labId };
      const bentrok = this.konflik(b, p);
      if (bentrok && bentrok.length === 0) this.taruh(b, p);
      else b.terkunci = false;
    }
  }

  private baris(peta: Map<number, Int32Array>, tipe: "GURU" | "KELAS" | "LAB", id: number): Int32Array {
    let r = peta.get(id);
    if (!r) {
      r = new Int32Array(this.ctx.jumlahSel).fill(KOSONG);
      this.ctx.jpHari.forEach((n, h) => {
        for (let j = n + 1; j <= this.ctx.lebar; j++) r![this.ctx.sel(h, j)] = TERLARANG;
      });
      for (const c of this.ctx.terlarang(tipe, id)) r[c] = TERLARANG;
      peta.set(id, r);
    }
    return r;
  }

  barisGuru(id: number) {
    return this.baris(this.guru, "GURU", id);
  }
  barisKelas(id: number) {
    return this.baris(this.kelas, "KELAS", id);
  }
  barisLab(id: number) {
    return this.baris(this.lab, "LAB", id);
  }

  salin(): Blok[] {
    return [...this.bloks.values()].map((b) => ({ ...b }));
  }

  /**
   * Blok yang harus dilepas agar b bisa menempati p.
   * null berarti posisi mustahil: di luar jam, terlarang, atau terhalang blok terkunci.
   */
  konflik(b: Blok, p: Posisi): Blok[] | null {
    const h = this.ctx.hari.indexOf(p.hari);
    if (h < 0 || p.mulai < 1 || p.mulai + b.durasi - 1 > this.ctx.jpHari[h]) return null;
    const rg = this.barisGuru(b.guruId);
    const rk = this.barisKelas(b.kelasId);
    const rl = p.labId === null ? null : this.barisLab(p.labId);
    const ids: number[] = [];
    const catat = (v: number) => {
      if (v === TERLARANG) return false;
      if (v !== KOSONG && v !== kunciDari(b.id) && !ids.includes(v)) ids.push(v);
      return true;
    };
    for (let j = p.mulai; j < p.mulai + b.durasi; j++) {
      const c = this.ctx.sel(h, j);
      if (!catat(rg[c]) || !catat(rk[c]) || (rl && !catat(rl[c]))) return null;
    }
    const hasil = ids.map((v) => this.bloks.get(idDari(v))!);
    const batas = this.ctx.guru.get(b.guruId)?.maxJpHari;
    if (batas) {
      if (b.durasi > batas) return null;
      const lain: Blok[] = [];
      let total = b.durasi;
      const awal = h * this.ctx.lebar;
      for (let c = awal; c < awal + this.ctx.lebar; c++) {
        const v = rg[c];
        if (v < 0 || v === kunciDari(b.id) || ids.includes(v)) continue;
        total++;
        const x = this.bloks.get(idDari(v))!;
        if (!lain.includes(x)) lain.push(x);
      }
      lain.sort((x, y) => x.durasi - y.durasi);
      while (total > batas) {
        const i = lain.findIndex((x) => !x.terkunci);
        if (i < 0) return null;
        const [x] = lain.splice(i, 1);
        total -= x.durasi;
        hasil.push(x);
      }
    }
    return hasil.some((x) => x.terkunci) ? null : hasil;
  }

  taruh(b: Blok, p: Posisi) {
    b.hari = p.hari;
    b.mulai = p.mulai;
    b.labId = p.labId;
    this.belum.delete(b.id);
    this.tandai(b, kunciDari(b.id));
  }

  lepas(b: Blok) {
    if (b.hari === null) return;
    this.tandai(b, KOSONG);
    b.hari = null;
    b.mulai = null;
    this.belum.add(b.id);
  }

  private tandai(b: Blok, v: number) {
    const h = this.ctx.hari.indexOf(b.hari!);
    const rg = this.barisGuru(b.guruId);
    const rk = this.barisKelas(b.kelasId);
    const rl = b.labId === null ? null : this.barisLab(b.labId);
    for (let j = b.mulai!; j < b.mulai! + b.durasi; j++) {
      const c = this.ctx.sel(h, j);
      rg[c] = v;
      rk[c] = v;
      if (rl) rl[c] = v;
    }
  }

  /** Mengganti satu blok dengan beberapa blok berdurasi lebih pendek, di tempat yang sama. */
  belahBlok(b: Blok, durasi: number[]): Blok[] {
    const asal = b.hari === null ? null : { hari: b.hari, mulai: b.mulai!, labId: b.labId };
    this.lepas(b);
    this.belum.delete(b.id);
    this.bloks.delete(b.id);
    let mulai = asal?.mulai ?? 0;
    return durasi.map((d) => {
      const n: Blok = { ...b, id: this.idBaru--, durasi: d, hari: null, mulai: null, terkunci: false };
      this.bloks.set(n.id, n);
      this.belum.add(n.id);
      if (asal) this.taruh(n, { ...asal, mulai });
      mulai += d;
      return n;
    });
  }

  hapus(b: Blok) {
    this.lepas(b);
    this.belum.delete(b.id);
    this.bloks.delete(b.id);
  }

  /** Menyatukan blok bersebelahan dari penugasan yang sama. */
  satukanBersebelahan() {
    const grup = new Map<string, Blok[]>();
    for (const b of this.bloks.values()) {
      if (b.hari === null || b.tugasId === null || b.terkunci) continue;
      const k = `${b.tugasId}|${b.hari}|${b.labId}`;
      grup.set(k, [...(grup.get(k) ?? []), b]);
    }
    for (const daftar of grup.values()) {
      daftar.sort((a, b) => a.mulai! - b.mulai!);
      for (let i = 0; i + 1 < daftar.length; ) {
        const [a, b] = [daftar[i], daftar[i + 1]];
        const ideal = this.ctx.mapel.get(a.mapelId)?.durasiIdeal ?? 2;
        if (a.mulai! + a.durasi === b.mulai && a.durasi + b.durasi <= Math.max(ideal, 2)) {
          const p = { hari: a.hari!, mulai: a.mulai!, labId: a.labId };
          this.hapus(b);
          this.lepas(a);
          a.durasi += b.durasi;
          this.taruh(a, p);
          daftar.splice(i + 1, 1);
        } else i++;
      }
    }
  }

  jpBelum(): number {
    let n = 0;
    for (const id of this.belum) n += this.bloks.get(id)!.durasi;
    return n;
  }

  /** Urutan isi satu baris pada satu hari. */
  private isiHari(baris: Int32Array, h: number): number[] {
    const awal = h * this.ctx.lebar;
    return Array.from(baris.subarray(awal, awal + this.ctx.jpHari[h]));
  }

  kosongKelas(kelasId: number, h: number): number {
    const isi = this.isiHari(this.barisKelas(kelasId), h);
    let akhir = isi.length - 1;
    while (akhir >= 0 && isi[akhir] < 0) akhir--;
    let n = 0;
    for (let i = 0; i < akhir; i++) if (isi[i] === KOSONG) n++;
    return n;
  }

  jedaGuru(guruId: number, h: number): number {
    const isi = this.isiHari(this.barisGuru(guruId), h);
    let awal = 0;
    let akhir = isi.length - 1;
    while (awal < isi.length && isi[awal] < 0) awal++;
    while (akhir >= 0 && isi[akhir] < 0) akhir--;
    let n = 0;
    for (let i = awal; i < akhir; i++) if (isi[i] === KOSONG) n++;
    return n;
  }

  /**
   * Pertemuan tambahan dari mapel yang sama pada hari yang sama. Pecahan yang menempel dan
   * totalnya tidak melebihi durasi ideal dianggap satu pertemuan, misalnya 2+2 dari mapel 4 JP.
   */
  gandaKelas(kelasId: number, h: number): number {
    const isi = this.isiHari(this.barisKelas(kelasId), h);
    const pertemuan = new Map<number, number>();
    let n = 0;
    for (let i = 0; i < isi.length; ) {
      if (isi[i] < 0) {
        i++;
        continue;
      }
      const m = this.bloks.get(idDari(isi[i]))!.mapelId;
      const blok = new Set<number>();
      const awal = i;
      for (; i < isi.length && isi[i] >= 0 && this.bloks.get(idDari(isi[i]))!.mapelId === m; i++) blok.add(isi[i]);
      const c = i - awal > (this.ctx.mapel.get(m)?.durasiIdeal ?? 0) ? blok.size : 1;
      const sudah = pertemuan.get(m) ?? 0;
      n += sudah > 0 ? c : c - 1;
      pertemuan.set(m, sudah + c);
    }
    return n;
  }

  lewatJeda(b: Pick<Blok, "durasi">, p: Pick<Posisi, "hari" | "mulai">): number {
    const jeda = this.ctx.jeda[this.ctx.hari.indexOf(p.hari)];
    let n = 0;
    for (let j = p.mulai; j < p.mulai + b.durasi - 1; j++) if (jeda.has(j)) n++;
    return n;
  }

  biayaKelas(kelasId: number, h: number): number {
    const ganda = this.ctx.masalah.aturan.mapelBedaHari ? this.gandaKelas(kelasId, h) : 0;
    return BOBOT.kosongKelas * this.kosongKelas(kelasId, h) + BOBOT.ganda * ganda;
  }

  biayaGuru(guruId: number, h: number): number {
    return BOBOT.jedaGuru * this.jedaGuru(guruId, h);
  }

  biayaTotal(): number {
    let n = 0;
    for (const id of new Set([...this.bloks.values()].map((b) => b.kelasId)))
      for (let h = 0; h < this.ctx.hari.length; h++) n += this.biayaKelas(id, h);
    for (const id of new Set([...this.bloks.values()].map((b) => b.guruId)))
      for (let h = 0; h < this.ctx.hari.length; h++) n += this.biayaGuru(id, h);
    for (const b of this.bloks.values())
      if (b.hari !== null) n += BOBOT.lewatJeda * this.lewatJeda(b, { hari: b.hari, mulai: b.mulai! });
    return n;
  }

  /** Jumlah pertemuan di atas jumlah ideal, makin besar makin banyak yang terpecah. */
  pecahan(): number {
    const jp = new Map<number, { jp: number; n: number; mapelId: number }>();
    for (const b of this.bloks.values()) {
      if (b.tugasId === null) continue;
      const t = jp.get(b.tugasId) ?? { jp: 0, n: 0, mapelId: b.mapelId };
      t.jp += b.durasi;
      t.n++;
      jp.set(b.tugasId, t);
    }
    let n = 0;
    for (const t of jp.values()) {
      const m = this.ctx.mapel.get(t.mapelId)!;
      n += Math.max(0, t.n - bagiJp(t.jp, m.durasiIdeal).length);
    }
    return n;
  }

  ringkasan(): Ringkasan {
    const r: Ringkasan = {
      jpTotal: 0,
      jpTerjadwal: 0,
      prioritasUtuh: 0,
      prioritasTotal: 0,
      jamKosongKelas: 0,
      jedaGuru: 0,
      mapelGandaSehari: 0,
    };
    const perTugas = new Map<number, { jp: number; utuh: number; mapelId: number }>();
    for (const b of this.bloks.values()) {
      r.jpTotal += b.durasi;
      if (b.hari !== null) r.jpTerjadwal += b.durasi;
      const m = this.ctx.mapel.get(b.mapelId);
      if (m?.prioritas === "TINGGI" && b.tugasId !== null) {
        const t = perTugas.get(b.tugasId) ?? { jp: 0, utuh: 0, mapelId: b.mapelId };
        t.jp += b.durasi;
        if (b.hari !== null && b.durasi >= m.durasiIdeal) t.utuh++;
        perTugas.set(b.tugasId, t);
      }
    }
    for (const t of perTugas.values()) {
      const ideal = this.ctx.mapel.get(t.mapelId)!.durasiIdeal;
      const target = bagiJp(t.jp, ideal).filter((d) => d >= ideal).length;
      r.prioritasTotal += target;
      r.prioritasUtuh += Math.min(target, t.utuh);
    }
    for (let h = 0; h < this.ctx.hari.length; h++) {
      for (const k of this.ctx.kelas.keys()) {
        r.jamKosongKelas += this.kosongKelas(k, h);
        r.mapelGandaSehari += this.gandaKelas(k, h);
      }
      for (const g of this.ctx.guru.keys()) r.jedaGuru += this.jedaGuru(g, h);
    }
    return r;
  }
}

// Int32Array menyimpan id blok. Id bisa negatif, jadi dipetakan ke bilangan positif.
function kunciDari(id: number): number {
  return id >= 0 ? id * 2 : -id * 2 - 1;
}
function idDari(v: number): number {
  return v % 2 === 0 ? v / 2 : -(v + 1) / 2;
}
