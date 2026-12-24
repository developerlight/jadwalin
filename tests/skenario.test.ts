import { test } from "node:test";
import assert from "node:assert/strict";
import { masalahContoh } from "../src/lib/contoh";
import { bandingkan, cariSkenario, cekBentrok, cekSelisih, susunJadwal } from "../src/lib/engine";

test("rekomendasi pindah selalu sah, berbeda, dan blok yang diminta sampai di tujuan", async () => {
  const m = masalahContoh(2);
  const awal = await susunJadwal(m, { detik: 2 });
  const terkunci = awal.filter((b) => b.hari !== null).slice(0, 3);
  terkunci.forEach((b) => (b.terkunci = true));
  let ada = 0;
  for (const i of [20, 60, 100, 140]) {
    const b = awal.filter((x) => x.hari !== null)[i];
    const hari = (b.hari! % 4) + 1;
    const h = await cariSkenario(m, awal, { blokId: b.id, hari, mulai: 1 }, { detik: 2 });
    for (const s of h.skenario) {
      ada++;
      assert.deepEqual(cekBentrok(m, s.bloks), []);
      assert.deepEqual(cekSelisih(m, s.bloks), []);
      assert.ok(s.bloks.every((x) => x.hari !== null));
      assert.ok(s.bloks.some((x) => x.tugasId === b.tugasId && x.hari === hari && x.mulai === 1 && x.durasi === b.durasi));
      for (const k of terkunci) assert.ok(s.bloks.some((x) => x.id === k.id && x.hari === k.hari && x.mulai === k.mulai && x.terkunci));
      assert.ok(s.perubahan.length > 0);
    }
    const n = h.skenario.map((s) => s.perubahan.length);
    assert.ok(n.every((x) => x >= n[0]), `rekomendasi 1 harus paling sedikit: ${n}`);
  }
  assert.ok(ada >= 4);
});

test("tujuan kosong langsung dipindahkan", async () => {
  const m = masalahContoh(1);
  m.tugas = m.tugas.slice(0, 1);
  const awal = await susunJadwal(m, { detik: 1 });
  const b = awal[0];
  const hari = [2, 3, 4].find((h) => !awal.some((x) => x.hari === h))!;
  const h = await cariSkenario(m, awal, { blokId: b.id, hari: hari ?? 1, mulai: 5 });
  assert.ok(h.langsung);
  assert.equal(bandingkan(awal, h.langsung!).length, 1);
});

test("tujuan di luar jam sekolah ditolak dengan alasan", async () => {
  const m = masalahContoh(1);
  const awal = await susunJadwal(m, { detik: 1 });
  const b = awal.find((x) => x.durasi === 4)!;
  const h = await cariSkenario(m, awal, { blokId: b.id, hari: 5, mulai: 5 });
  assert.equal(h.langsung, null);
  assert.equal(h.skenario.length, 0);
  assert.ok(h.alasan);
});
