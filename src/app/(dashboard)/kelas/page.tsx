"use client";

import { HalamanMaster } from "@/components/app/HalamanMaster";
import { TombolKetersediaan } from "@/components/app/KetersediaanDialog";
import { useDaftar, useOpsi } from "@/hooks/use-opsi";

export default function HalamanKelas() {
  const jurusan = useOpsi("jurusan");
  const guru = useOpsi("guru");
  const tingkat = [...new Set<string>(useDaftar("kelas").map((k) => k.tingkat))].sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  return (
    <HalamanMaster
      jenis="kelas"
      judul="Kelas"
      benda="kelas"
      keterangan="Rombongan belajar yang akan dibuatkan jadwal."
      awal={{ nama: "", tingkat: "", jurusanId: undefined, waliKelasId: null }}
      saringan={[
        { kunci: "jurusanId", label: "Jurusan", opsi: jurusan },
        { kunci: "tingkat", label: "Tingkat", opsi: tingkat.map((t) => ({ value: t, label: `Tingkat ${t}` })) },
      ]}
      bidang={[
        { nama: "nama", label: "Nama kelas", tipe: "teks", placeholder: "XI RPL 1", setengah: true },
        { nama: "tingkat", label: "Tingkat", tipe: "teks", placeholder: "XI", setengah: true },
        { nama: "jurusanId", label: "Jurusan", tipe: "pilihId", opsi: jurusan, placeholder: "Pilih jurusan" },
        { nama: "waliKelasId", label: "Wali kelas", tipe: "pilihId", opsi: guru, placeholder: "Pilih guru", opsional: true },
      ]}
      kolom={[
        { key: "nama", label: "Nama", urut: true, isi: (r) => r.nama },
        { key: "tingkat", label: "Tingkat", urut: true, isi: (r) => r.tingkat },
        { key: "jurusan", label: "Jurusan", isi: (r) => r.jurusan.nama },
        { key: "wali", label: "Wali kelas", isi: (r) => r.waliKelas?.nama ?? "Belum dipilih" },
        { key: "jp", label: "JP per minggu", isi: (r) => r.jpDitugaskan },
      ]}
      aksiBaris={(r) => <TombolKetersediaan tipe="KELAS" id={r.id} nama={r.nama} />}
    />
  );
}
