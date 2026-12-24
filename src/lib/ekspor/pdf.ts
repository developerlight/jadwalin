import { jsPDF } from "jspdf";
import autoTable, { type CellDef } from "jspdf-autotable";
import { WARNA_JEDA, WARNA_KEPALA, WARNA_PRIORITAS, WARNA_TUTUP, type Dokumen, type Sel } from "./lembar";

function gaya(s: Sel, lebar: boolean): CellDef["styles"] {
  if (s.gaya === "LABEL") return { fontStyle: "bold" };
  if (s.gaya === "JEDA") return { fillColor: `#${WARNA_JEDA}`, fontSize: lebar ? 6 : 7, cellPadding: lebar ? 0.4 : 0.8 };
  if (s.gaya === "TUTUP") return { fillColor: `#${WARNA_TUTUP}`, cellPadding: 0.8 };
  if (s.gaya === "BLOK" && s.prioritas) return { fillColor: `#${WARNA_PRIORITAS[s.prioritas]}` };
  return {};
}

/** Di jadwal satu sekolah, sel setinggi 1 JP ditulis sebaris agar tabel dan tanda tangan muat satu halaman. */
function isiSel(s: Sel, lebar: boolean): string {
  return s.teks.filter(Boolean).join(lebar && (s.rowSpan ?? 1) === 1 ? " / " : "\n");
}

export function buatPdf(d: Dokumen): ArrayBuffer {
  const pertama = d.lembar[0]?.lebar ? "a3" : "a4";
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: pertama });
  doc.setProperties({ title: `${d.lembar.length === 1 ? d.lembar[0].judul : "Jadwal Pelajaran"} ${d.subjudul}` });

  d.lembar.forEach((l, i) => {
    if (i > 0) doc.addPage(l.lebar ? "a3" : "a4", "landscape");
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    doc.setTextColor(20).setFont("helvetica", "bold").setFontSize(13);
    doc.text(d.sekolah, W / 2, 11, { align: "center" });
    doc.setFont("helvetica", "normal").setFontSize(8);
    if (d.alamat) doc.text(d.alamat, W / 2, 15.5, { align: "center", maxWidth: W - 40 });
    doc.setFont("helvetica", "bold").setFontSize(11);
    doc.text(l.judul, W / 2, 22, { align: "center", maxWidth: W - 40 });
    doc.setFont("helvetica", "normal").setFontSize(8.5);
    doc.text([d.subjudul, ...l.keterangan, ...(d.draf ? ["DRAF, belum disahkan"] : [])].join("  |  "), W / 2, 27, { align: "center" });

    autoTable(doc, {
      startY: 30,
      margin: { left: 10, right: 10, bottom: 10 },
      head: [l.kepala],
      body: l.baris.map((r) =>
        r.flatMap((s): CellDef[] =>
          s ? [{ content: isiSel(s, l.lebar), rowSpan: s.rowSpan ?? 1, colSpan: s.colSpan ?? 1, styles: gaya(s, l.lebar) }] : [],
        ),
      ),
      theme: "grid",
      styles: {
        fontSize: l.lebar ? 6 : 7.5,
        cellPadding: l.lebar ? 0.4 : 1.1,
        halign: "center",
        valign: "middle",
        lineColor: 150,
        lineWidth: 0.1,
        textColor: 20,
        minCellHeight: l.lebar ? 3.4 : 7,
      },
      headStyles: { fillColor: `#${WARNA_KEPALA}`, textColor: 255 },
      columnStyles: l.lebar ? { 0: { cellWidth: 13 }, 1: { cellWidth: 7 }, 2: { cellWidth: 18 } } : Object.fromEntries(l.kepala.map((_, n) => [n, { cellWidth: n === 0 ? 9 : (W - 29) / (l.kepala.length - 1) }])),
    });

    let y = (doc as any).lastAutoTable.finalY + 5;
    for (const g of l.legenda ?? []) {
      if (g.isi.length === 0) continue;
      const teks = doc
        .setFontSize(6.5)
        .splitTextToSize(`${g.judul}: ${g.isi.map(([a, b]) => `${a} = ${b}`).join("; ")}`, W - 20) as string[];
      if (y + teks.length * 2.8 > H - 10) {
        doc.addPage(l.lebar ? "a3" : "a4", "landscape");
        y = 15;
      }
      doc.text(teks, 10, y);
      y += teks.length * 2.8 + 1.5;
    }

    const pengesah = d.pengesah.filter((p) => p.nama);
    if (pengesah.length > 0) {
      if (y + 32 > H - 6) {
        doc.addPage(l.lebar ? "a3" : "a4", "landscape");
        y = 15;
      }
      doc.setFontSize(8.5);
      pengesah.forEach((p, n) => {
        // Pejabat pertama (kepala sekolah) di kanan bersama tempat dan tanggal.
        const x = n === 0 ? W - 55 : 55;
        doc.setFont("helvetica", "normal");
        if (n === 0) doc.text(`${d.kota ? `${d.kota}, ` : ""}${d.tanggal}`, x, y + 2, { align: "center" });
        doc.text(p.jabatan, x, y + 6, { align: "center" });
        doc.setFont("helvetica", "bold").text(p.nama, x, y + 24, { align: "center" });
        doc.setFont("helvetica", "normal");
        if (p.nip) doc.text(`NIP ${p.nip}`, x, y + 28, { align: "center" });
      });
    }
  });
  return doc.output("arraybuffer");
}
