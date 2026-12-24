"use client";

import { HalamanMaster } from "@/components/app/HalamanMaster";
import { useOpsi } from "@/hooks/use-opsi";
import { LABEL_PRIORITAS, LencanaPrioritas } from "@/components/app/Prioritas";

export default function HalamanMapel() {
  const lab = useOpsi("lab");
  return (
    <HalamanMaster
      jenis="mapel"
      judul="Mata Pelajaran"
      benda="mapel"
      keterangan="Prioritas dan durasi menentukan cara JP dibagi. Mapel produktif biasanya prioritas tinggi dengan 4 JP per pertemuan."
      awal={{ kode: "", nama: "", prioritas: "SEDANG", durasiIdeal: 2, bolehDipecah: true, butuhLab: false, labIds: [] }}
      saringan={[
        {
          kunci: "prioritas",
          label: "Prioritas",
          opsi: Object.entries(LABEL_PRIORITAS).map(([value, label]) => ({ value, label: `Prioritas ${label.toLowerCase()}` })),
        },
        {
          kunci: "butuhLab",
          label: "Kebutuhan lab",
          opsi: [
            { value: "1", label: "Butuh lab" },
            { value: "0", label: "Tanpa lab" },
          ],
        },
      ]}
      bidang={[
        { nama: "nama", label: "Nama mapel", tipe: "teks" },
        { nama: "kode", label: "Kode", tipe: "teks", setengah: true, bantuan: "Tampil di jadwal satu sekolah" },
        {
          nama: "prioritas",
          label: "Prioritas",
          tipe: "pilih",
          setengah: true,
          opsi: Object.entries(LABEL_PRIORITAS).map(([value, label]) => ({ value, label })),
          bantuan: "Prioritas tinggi dicarikan tempat lebih dulu",
        },
        { nama: "durasiIdeal", label: "JP per pertemuan", tipe: "angka", bantuan: "Contoh: 8 JP seminggu dengan 4 JP per pertemuan menjadi dua hari" },
        { nama: "bolehDipecah", label: "Boleh dipecah", tipe: "saklar", bantuan: "Bila tidak ada tempat, 4 JP boleh menjadi 2+2" },
        { nama: "butuhLab", label: "Membutuhkan lab", tipe: "saklar" },
        {
          nama: "labIds",
          label: "Lab yang boleh dipakai",
          tipe: "banyakId",
          opsi: lab,
          placeholder: "Semua lab yang mengizinkan kelasnya",
          opsional: true,
          tampil: (n) => n.butuhLab,
        },
      ]}
      kolom={[
        { key: "nama", label: "Nama", urut: true, isi: (r) => r.nama },
        { key: "kode", label: "Kode", urut: true, isi: (r) => r.kode },
        { key: "prioritas", label: "Prioritas", urut: true, isi: (r) => <LencanaPrioritas nilai={r.prioritas} /> },
        {
          key: "durasiIdeal",
          label: "Per pertemuan",
          urut: true,
          isi: (r) => `${r.durasiIdeal} JP${r.bolehDipecah ? "" : ", tidak dipecah"}`,
        },
        {
          key: "lab",
          label: "Lab",
          isi: (r) => (
            <span className="block min-w-48 whitespace-normal">
              {r.butuhLab ? r.lab.map((l: any) => l.nama).join(", ") || "Lab mana pun yang diizinkan" : "Tidak perlu"}
            </span>
          ),
        },
      ]}
    />
  );
}
