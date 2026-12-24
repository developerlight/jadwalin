"use client";

import { HalamanMaster } from "@/components/app/HalamanMaster";
import { TombolKetersediaan } from "@/components/app/KetersediaanDialog";
import { useOpsi } from "@/hooks/use-opsi";

export default function HalamanLab() {
  const jurusan = useOpsi("jurusan");
  const kelas = useOpsi("kelas");
  return (
    <HalamanMaster
      jenis="lab"
      judul="Laboratorium"
      benda="lab"
      keterangan="Atur jurusan atau kelas yang boleh memakai tiap lab, dan jam lab yang tidak tersedia."
      awal={{ kode: "", nama: "", jurusanIds: [], kelasIds: [] }}
      saringan={[{ kunci: "jurusanId", label: "Jurusan", opsi: jurusan }]}
      bidang={[
        { nama: "nama", label: "Nama lab", tipe: "teks", placeholder: "Lab Komputer 1", setengah: true },
        { nama: "kode", label: "Kode", tipe: "teks", placeholder: "LAB1", setengah: true },
        { nama: "jurusanIds", label: "Jurusan yang diizinkan", tipe: "banyakId", opsi: jurusan, placeholder: "Semua jurusan", opsional: true },
        {
          nama: "kelasIds",
          label: "Kelas tambahan yang diizinkan",
          tipe: "banyakId",
          opsi: kelas,
          placeholder: "Tidak ada",
          opsional: true,
          bantuan: "Bila jurusan dan kelas sama-sama kosong, semua kelas boleh memakai lab ini.",
        },
      ]}
      kolom={[
        { key: "nama", label: "Nama", urut: true, isi: (r) => r.nama },
        { key: "kode", label: "Kode", urut: true, isi: (r) => r.kode },
        {
          key: "izin",
          label: "Boleh dipakai",
          isi: (r) => (
            <span className="block min-w-48 whitespace-normal">
              {[...r.jurusan.map((x: any) => x.kode), ...r.kelas.map((x: any) => x.nama)].join(", ") || "Semua kelas"}
            </span>
          ),
        },
      ]}
      aksiBaris={(r) => <TombolKetersediaan tipe="LAB" id={r.id} nama={r.nama} />}
    />
  );
}
