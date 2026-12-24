"use client";

import { HalamanMaster } from "@/components/app/HalamanMaster";

export default function HalamanJurusan() {
  return (
    <HalamanMaster
      jenis="jurusan"
      judul="Jurusan"
      benda="jurusan"
      keterangan="Dipakai untuk mengelompokkan kelas dan menentukan lab yang boleh dipakai."
      awal={{ kode: "", nama: "" }}
      bidang={[
        { nama: "kode", label: "Kode", tipe: "teks", placeholder: "RPL" },
        { nama: "nama", label: "Nama jurusan", tipe: "teks", placeholder: "Rekayasa Perangkat Lunak" },
      ]}
      kolom={[
        { key: "nama", label: "Nama", urut: true, isi: (r) => r.nama },
        { key: "kode", label: "Kode", urut: true, isi: (r) => r.kode },
        { key: "kelas", label: "Jumlah kelas", isi: (r) => r._count.kelas },
      ]}
    />
  );
}
