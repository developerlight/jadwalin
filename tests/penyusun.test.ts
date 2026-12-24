import { test } from "node:test";
import assert from "node:assert/strict";
import { masalahContoh } from "../src/lib/contoh";
import { Konteks, Papan, cekBentrok, cekSelisih, susunJadwal } from "../src/lib/engine";

test("12 kelas tersusun lengkap tanpa bentrok dan blok prioritas utuh", async () => {
  const m = masalahContoh(2);
  const b = await susunJadwal(m, { detik: 3 });
  assert.deepEqual(cekBentrok(m, b), []);
  assert.deepEqual(cekSelisih(m, b), []);
  const r = new Papan(new Konteks(m), b).ringkasan();
  assert.equal(r.jpTerjadwal, r.jpTotal);
  assert.equal(r.prioritasUtuh, r.prioritasTotal);

  // Dihitung langsung dari blok, tidak lewat ringkasan, supaya celah hitungan ikut tertangkap.
  const hari = new Set(b.map((x) => `${x.kelasId}:${x.mapelId}:${x.hari}`));
  assert.ok(b.length - hari.size <= 3, `${b.length - hari.size} mapel muncul dua kali sehari`);
});

test("larangan, batas harian, dan blok terkunci dihormati", async () => {
  const m = masalahContoh(1);
  for (let j = 1; j <= 9; j++) m.larangan.push({ tipe: "GURU", refId: 1, hari: 1, jpKe: j });
  m.guru[2].maxJpHari = 8;
  const awal = await susunJadwal(m, { detik: 1 });
  const kunci = awal.filter((b) => b.hari !== null).slice(0, 5).map((b) => ({ ...b, terkunci: true }));
  const b = await susunJadwal(m, { detik: 1, terkunci: kunci, benih: 9 });
  assert.deepEqual(cekBentrok(m, b), []);
  assert.deepEqual(cekSelisih(m, b), []);
  for (const k of kunci)
    assert.ok(b.some((x) => x.terkunci && x.tugasId === k.tugasId && x.hari === k.hari && x.mulai === k.mulai && x.labId === k.labId));
});

test("blok tidak melewati istirahat bila aturan dimatikan", async () => {
  const m = masalahContoh(1);
  m.aturan.bolehLewatIstirahat = false;
  const b = await susunJadwal(m, { detik: 2 });
  assert.deepEqual(cekBentrok(m, b), []);
});

test("kebutuhan yang mustahil dilaporkan sebagai belum terjadwal, bukan dipaksakan", async () => {
  const m = masalahContoh(1);
  m.tugas[0].jp += 20;
  const b = await susunJadwal(m, { detik: 2 });
  assert.deepEqual(cekBentrok(m, b), []);
  assert.deepEqual(cekSelisih(m, b), []);
  assert.ok(b.some((x) => x.hari === null));
});

test("lab yang kelebihan beban tidak menahan mapel lain", async () => {
  const m = masalahContoh(3); // butuh 216 JP lab, kapasitas 4 lab hanya 180 JP
  const b = await susunJadwal(m, { detik: 4 });
  assert.deepEqual(cekBentrok(m, b), []);
  const belum = b.filter((x) => x.hari === null);
  const jpNonLab = belum.filter((x) => !m.mapel[x.mapelId - 1].butuhLab).reduce((n, x) => n + x.durasi, 0);
  assert.ok(jpNonLab <= 4, `${jpNonLab} JP mapel nonlab tidak kebagian tempat`);
});
