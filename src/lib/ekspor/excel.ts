import ExcelJS from "exceljs";
import { WARNA_JEDA, WARNA_KEPALA, WARNA_PRIORITAS, WARNA_TUTUP, type Dokumen, type Sel } from "./lembar";

const isi = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb: `FF${argb}` } });
const garis: Partial<ExcelJS.Borders> = Object.fromEntries(
  ["top", "left", "bottom", "right"].map((s) => [s, { style: "thin", color: { argb: "FF999999" } }]),
);

function warna(s: Sel): string | null {
  if (s.gaya === "JEDA") return WARNA_JEDA;
  if (s.gaya === "TUTUP") return WARNA_TUTUP;
  if (s.gaya === "BLOK" && s.prioritas) return WARNA_PRIORITAS[s.prioritas];
  return null;
}

/** Nama lembar Excel maksimal 31 karakter, unik tanpa membedakan huruf besar, dan tanpa beberapa simbol. */
export function namaLembar(nama: string, terpakai: Set<string>): string {
  const bersih = nama.replace(/[\\/?*[\]:]/g, " ").replace(/^'+|'+$/g, "").trim() || "Lembar";
  let hasil = bersih.slice(0, 31).trim();
  for (let n = 2; terpakai.has(hasil.toLowerCase()); n++) hasil = `${bersih.slice(0, 27).trim()} ${n}`;
  terpakai.add(hasil.toLowerCase());
  return hasil;
}

export async function buatExcel(d: Dokumen): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  const terpakai = new Set<string>();
  for (const l of d.lembar) {
    const kolom = l.kepala.length;
    const kepalaTabel = 6;
    const ws = wb.addWorksheet(namaLembar(l.nama, terpakai), {
      views: [{ state: "frozen", xSplit: l.lebar ? 3 : 1, ySplit: kepalaTabel }],
      pageSetup: {
        orientation: "landscape",
        paperSize: (l.lebar ? 8 : 9) as ExcelJS.PaperSize,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: l.lebar ? 0 : 1,
        printTitlesRow: `${kepalaTabel}:${kepalaTabel}`,
        margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
      },
    });
    const judul: [string, number, boolean][] = [
      [d.sekolah, 14, true],
      [d.alamat, 9, false],
      [l.judul, 12, true],
      [[d.subjudul, ...l.keterangan, ...(d.draf ? ["DRAF, belum disahkan"] : [])].join("  |  "), 9, false],
    ];
    judul.forEach(([teks, size, bold], i) => {
      ws.mergeCells(i + 1, 1, i + 1, kolom);
      const c = ws.getCell(i + 1, 1);
      c.value = teks;
      c.font = { size, bold };
      c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    });
    l.kepala.forEach((teks, i) => {
      const c = ws.getCell(kepalaTabel, i + 1);
      c.value = teks;
      c.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
      c.fill = isi(WARNA_KEPALA);
      c.border = garis;
      c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    });
    l.baris.forEach((r, i) => {
      const y = kepalaTabel + 1 + i;
      r.forEach((s, j) => {
        if (!s) return;
        const c = ws.getCell(y, j + 1);
        const teks = s.teks.filter(Boolean).join("\n");
        c.value = s.gaya === "LABEL" && /^\d+$/.test(teks) ? Number(teks) : teks;
        c.font = { size: l.lebar ? 8 : 9, bold: s.gaya === "LABEL" };
        c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        const w = warna(s);
        if (w) c.fill = isi(w);
        const [rs, cs] = [s.rowSpan ?? 1, s.colSpan ?? 1];
        if (rs > 1 || cs > 1) ws.mergeCells(y, j + 1, y + rs - 1, j + cs);
        for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) ws.getCell(y + a, j + 1 + b).border = garis;
      });
      ws.getRow(y).height = r.some((s) => s?.gaya === "JEDA") ? 15 : l.lebar ? 24 : 34;
    });
    ws.columns.forEach((c, i) => {
      c.width = l.lebar ? ([9, 5, 13][i] ?? 15) : i === 0 ? 5 : 27;
    });

    let y = kepalaTabel + l.baris.length + 2;
    const pengesah = d.pengesah.filter((p) => p.nama);
    pengesah.forEach((p, n) => {
      const x = n === 0 ? Math.max(1, kolom - 1) : l.lebar ? 4 : 2;
      const tulis = (dy: number, teks: string, bold = false) => {
        const c = ws.getCell(y + dy, x);
        c.value = teks;
        c.font = { size: 10, bold };
      };
      if (n === 0) tulis(0, `${d.kota ? `${d.kota}, ` : ""}${d.tanggal}`);
      tulis(1, p.jabatan);
      tulis(5, p.nama, true);
      if (p.nip) tulis(6, `NIP ${p.nip}`);
    });
    if (pengesah.length > 0) y += 9;
    for (const g of l.legenda ?? []) {
      if (g.isi.length === 0) continue;
      ws.getCell(y, 1).value = g.judul;
      ws.getCell(y++, 1).font = { bold: true, size: 9 };
      for (const [a, b] of g.isi) {
        ws.getCell(y, 1).value = a;
        ws.getCell(y, 3).value = b;
        ws.getCell(y, 1).font = ws.getCell(y, 3).font = { size: 9 };
        y++;
      }
      y++;
    }
  }
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}
