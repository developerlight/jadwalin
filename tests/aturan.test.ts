import { test } from "node:test";
import assert from "node:assert/strict";
import { masalahContoh } from "../src/lib/contoh";
import { Konteks, Papan, alasanBelum, bagiJp, belah, blokBaru, cekBentrok, cekKesiapan, cekSelisih, cekTarget, hitungSlot, jedaSetelah, selaraskan } from "../src/lib/engine";

test("JP dibagi sesuai durasi ideal dan menghindari pecahan 1 JP", () => {
  assert.deepEqual(bagiJp(8, 4), [4, 4]);
  assert.deepEqual(bagiJp(6, 4), [4, 2]);
  assert.deepEqual(bagiJp(7, 4), [4, 3]);
  assert.deepEqual(bagiJp(5, 4), [3, 2]);
  assert.deepEqual(bagiJp(9, 4), [4, 3, 2]);
  assert.deepEqual(bagiJp(3, 2), [2, 1]);
  assert.deepEqual(bagiJp(3, 4), [3]);
  for (let ideal = 1; ideal <= 6; ideal++)
    for (let jp = 1; jp <= 24; jp++) assert.equal(bagiJp(jp, ideal).reduce((a, b) => a + b, 0), jp);
});

test("blok 4 JP dibelah menjadi 2+2", () => {
  assert.deepEqual(belah(4), [2, 2]);
  assert.deepEqual(belah(5), [3, 2]);
  assert.deepEqual(belah(2), [1, 1]);
  assert.equal(belah(1), null);
});

test("upacara dan istirahat menggeser jam tanpa memakai nomor JP", () => {
  const hari = {
    jamMulai: "07:00",
    slots: [
      { tipe: "KEGIATAN" as const, nama: "Upacara", durasi: 45 },
      { tipe: "JP" as const, durasi: 45 },
      { tipe: "ISTIRAHAT" as const, durasi: 15 },
      { tipe: "JP" as const, durasi: 40 },
    ],
  };
  const s = hitungSlot(hari);
  assert.deepEqual(s.map((x) => x.jpKe), [null, 1, null, 2]);
  assert.equal(s[1].mulai, "07.45");
  assert.equal(s[3].selesai, "09.25");
  assert.deepEqual([...jedaSetelah(hari)], [1]);
});

test("kesiapan menolak JP berlebih, lab yang tidak diizinkan, dan JP yang tidak sesuai target", () => {
  const m = masalahContoh(1);
  assert.deepEqual(cekKesiapan(m), []);
  assert.deepEqual(cekTarget(m), []);
  m.guru[0].maxJp = 5;
  m.guru[3].targetJp += 2;
  m.lab.forEach((l) => (l.jurusanIds = [99]));
  const t = cekKesiapan(m);
  assert.ok(t.some((x) => x.tingkat === "ERROR" && x.judul.includes("melebihi batas JP")));
  assert.ok(t.some((x) => x.tingkat === "ERROR" && x.judul.includes("Tidak ada lab")));
  assert.ok(t.some((x) => x.tingkat === "ERROR" && x.judul.includes(`${m.guru[3].nama} belum sesuai target`)));
  m.guru[4].targetJp -= 1;
  assert.deepEqual(cekTarget(m).map((x) => x.selisih), [-2, 1]);
});

test("bentrok guru, kelas, lab, dan jam terlarang terdeteksi", () => {
  const m = masalahContoh(1);
  const a = { ...blokBaru(m.tugas[0], 2, 1), hari: 2, mulai: 1, labId: 1 };
  assert.deepEqual(cekBentrok(m, [a]), []);
  const sekelas = m.tugas.find((t) => t.kelasId === a.kelasId && t.guruId !== a.guruId)!;
  assert.equal(cekBentrok(m, [a, { ...blokBaru(sekelas, 2, 2), hari: 2, mulai: 2 }]).length, 1);
  m.larangan.push({ tipe: "GURU", refId: a.guruId, hari: 2, jpKe: 2 });
  assert.match(cekBentrok(m, [a])[0].pesan, /tidak tersedia/);
  assert.match(cekBentrok(m, [{ ...a, mulai: 10 }])[0].pesan, /di luar jam sekolah/);
  assert.match(cekBentrok(m, [{ ...a, mulai: 5, labId: null }])[0].pesan, /lab/);
});

test("batas JP harian guru dihormati", () => {
  const m = masalahContoh(1);
  m.guru[0].maxJpHari = 4;
  const milik = m.tugas.filter((t) => t.guruId === 1);
  const a = { ...blokBaru(milik[0], 4, 1), hari: 2, mulai: 1, labId: 1 };
  const b = blokBaru(milik[1], 4, 2);
  const p = new Papan(new Konteks(m), [a, b]);
  const k = p.konflik(p.bloks.get(2)!, { hari: 2, mulai: 5, labId: 1 });
  assert.deepEqual(k!.map((x) => x.id), [1]);
  assert.equal(cekBentrok(m, [a, { ...b, hari: 2, mulai: 5, labId: 1 }]).length, 1);
});

test("penyelarasan mengikuti penugasan terbaru dan mempertahankan posisi yang sah", () => {
  const m = masalahContoh(1);
  const t = m.tugas.find((x) => m.mapel[x.mapelId - 1].kode === "MTK")!;
  const lain = m.tugas.find((x) => x.kelasId === t.kelasId && m.mapel[x.mapelId - 1].kode === "PPKN")!;
  m.tugas = [t, lain];
  const bloks = [
    { ...blokBaru(t, 2, 1), hari: 2, mulai: 1 },
    { ...blokBaru(t, 2, 2), hari: 3, mulai: 1 },
    { ...blokBaru(lain, 2, 3), tugasId: null, hari: 4, mulai: 1 },
  ];
  t.jp = 6;
  assert.equal(cekSelisih(m, bloks).length, 3);
  const h = selaraskan(m, bloks);
  assert.deepEqual(cekSelisih(m, h), []);
  assert.equal(h.filter((b) => b.tugasId === t.id && b.hari !== null).length, 2);
  assert.equal(h.filter((b) => b.hari === null).length, 2);
});

test("alasan belum terjadwal menunjuk tempat kosong bila ada", () => {
  const m = masalahContoh(1);
  const b = blokBaru(m.tugas[0], 2, 1);
  const ctx = new Konteks(m);
  assert.match(alasanBelum(ctx, new Papan(ctx, [b]), b).sebab, /Masih ada tempat kosong/);
});
