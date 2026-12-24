import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { masalahContoh } from "../src/lib/contoh";
import { susunJadwal, susunKisi, blokBaru, jumlahJp } from "../src/lib/engine";
import { susunLembar, type Dokumen } from "../src/lib/ekspor/lembar";
import { buatPdf } from "../src/lib/ekspor/pdf";
import { buatExcel, namaLembar } from "../src/lib/ekspor/excel";

test("setiap baris lembar menutup semua kolom tepat satu kali", async () => {
  const m = masalahContoh(2);
  const b = await susunJadwal(m, { detik: 1 });
  for (const jenis of ["sekolah", "kelas", "guru", "lab"] as const) {
    const semua = susunLembar(m, b, jenis);
    assert.ok(semua.length > 0);
    for (const l of semua) {
      const n = l.kepala.length;
      const isi = l.baris.map(() => Array(n).fill(0));
      l.baris.forEach((r, y) => {
        assert.equal(r.length, n);
        r.forEach((s, x) => {
          if (!s) return;
          for (let i = 0; i < (s.rowSpan ?? 1); i++) for (let j = 0; j < (s.colSpan ?? 1); j++) isi[y + i][x + j]++;
        });
      });
      assert.ok(isi.flat().every((v) => v === 1), `${jenis} ${l.nama}`);
    }
  }
});

test("blok yang melewati istirahat tampil dua bagian dengan jumlah JP utuh", () => {
  const m = masalahContoh(1);
  const b = { ...blokBaru(m.tugas[0], 4, 1), hari: 2, mulai: 3, labId: 1 };
  const bagian = susunKisi(m.hari, [b]).flatMap((r) => (r.tipe === "JP" ? r.sel : [])).filter((s) => s.jenis === "BLOK");
  assert.deepEqual(bagian.map((s) => [s.mulai, s.durasi]), [[3, 2], [5, 2]]);
  assert.equal(susunKisi(m.hari, []).filter((r) => r.tipe === "JP").length, Math.max(...m.hari.map(jumlahJp)));
});

test("PDF dan Excel bisa dibuat dan memuat pengesah", async () => {
  const m = masalahContoh(1);
  const b = await susunJadwal(m, { detik: 1 });
  const dok: Dokumen = {
    sekolah: "SMK Contoh", alamat: "Jalan Contoh", subjudul: "Tahun Ajaran 2026/2027", kota: "Malang", tanggal: "24 Desember 2026",
    draf: false, pengesah: [{ jabatan: "Kepala Sekolah", nama: "Nama Kepala", nip: "123" }], lembar: susunLembar(m, b, "guru"),
  };
  assert.equal(Buffer.from(buatPdf(dok)).subarray(0, 5).toString(), "%PDF-");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await buatExcel(dok));
  assert.equal(wb.worksheets.length, dok.lembar.length);
  const teks: string[] = [];
  wb.worksheets[0].eachRow((r) => r.eachCell((c) => teks.push(String(c.value))));
  assert.ok(teks.includes("Nama Kepala") && teks.includes("NIP 123"));
});

test("nama lembar Excel selalu sah dan unik", () => {
  const t = new Set<string>();
  const a = namaLembar("Guru Projek Kreatif dan Kewirausahaan 1", t);
  const b = namaLembar("Guru Projek Kreatif dan Kewirausahaan 2", t);
  assert.ok(a.length <= 31 && b.length <= 31 && a !== b);
  assert.equal(namaLembar("X/RPL:1", t), "X RPL 1");
});
