import { test } from "node:test";
import assert from "node:assert/strict";
import { HARI_BAWAAN, keMasalah } from "../src/lib/contoh";
import { dataSmk } from "../src/lib/contoh-smk";
import { Konteks, Papan, cekBentrok, cekKesiapan, cekSelisih, hitungSlot, susunJadwal } from "../src/lib/engine";

test("data SMK: 6 jurusan, 26 kelas, 45 guru, 40 JP per kelas, wali kelas tidak rangkap", () => {
  const d = dataSmk();
  assert.deepEqual([d.jurusan.length, d.kelas.length, d.guru.length], [6, 26, 45]);
  for (const k of d.kelas) {
    assert.equal(d.tugas.filter((t) => t.kelas === k.nama).reduce((n, t) => n + t.jp, 0), 40, k.nama);
    assert.ok(d.tugas.some((t) => t.kelas === k.nama && t.guru === k.wali), `wali ${k.nama}`);
  }
  assert.equal(new Set(d.kelas.map((k) => k.wali)).size, 26);
  assert.equal(new Set(d.mapel.map((m) => m.kode)).size, d.mapel.length);
  assert.deepEqual(cekKesiapan(keMasalah(d)), []);
});

test("Senin sampai Sabtu, satu istirahat, selalu pukul 10.00", () => {
  const aktif = HARI_BAWAAN.filter((h) => h.aktif);
  assert.deepEqual(aktif.map((h) => h.hari), [1, 2, 3, 4, 5, 6]);
  for (const h of aktif) assert.deepEqual(hitungSlot(h).filter((s) => s.tipe === "ISTIRAHAT").map((s) => s.mulai), ["10.00"]);
});

test("26 kelas SMK tersusun lengkap tanpa bentrok", async () => {
  const m = keMasalah(dataSmk());
  const b = await susunJadwal(m, { detik: 8 });
  assert.deepEqual(cekBentrok(m, b), []);
  assert.deepEqual(cekSelisih(m, b), []);
  const r = new Papan(new Konteks(m), b).ringkasan();
  console.log(r);
  assert.equal(r.jpTerjadwal, 1040);
});
