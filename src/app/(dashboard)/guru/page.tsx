"use client";

import { HalamanMaster } from "@/components/app/HalamanMaster";
import { TombolKetersediaan } from "@/components/app/KetersediaanDialog";
import { cn } from "@/lib/utils";

export default function HalamanGuru() {
  return (
    <HalamanMaster
      jenis="guru"
      judul="Guru"
      benda="guru"
      keterangan="Tentukan jatah JP tiap guru dan jam yang tidak bisa dipakai mengajar."
      awal={{ kode: "", nama: "", nip: "", targetJp: 24, maxJp: 24, maxJpHari: null }}
      saringan={[
        {
          kunci: "sesuai",
          label: "Kesesuaian target",
          opsi: [
            { value: "1", label: "Sesuai target" },
            { value: "0", label: "Belum sesuai target" },
          ],
        },
      ]}
      bidang={[
        { nama: "nama", label: "Nama lengkap", tipe: "teks", placeholder: "Nama dan gelar" },
        { nama: "kode", label: "Kode", tipe: "teks", setengah: true, bantuan: "Tampil di jadwal satu sekolah" },
        { nama: "nip", label: "NIP", tipe: "teks", setengah: true, opsional: true },
        { nama: "targetJp", label: "Target JP per minggu", tipe: "angka", setengah: true, bantuan: "Penugasan harus tepat sejumlah ini. Isi 0 bila tidak mengajar" },
        { nama: "maxJp", label: "Batas maksimal JP per minggu", tipe: "angka", setengah: true, bantuan: "Penugasan di atas angka ini ditolak" },
        { nama: "maxJpHari", label: "Batas JP per hari", tipe: "angka", opsional: true, bantuan: "Kosongkan bila mengikuti jam sekolah" },
      ]}
      kolom={[
        {
          key: "nama",
          label: "Nama",
          urut: true,
          isi: (r) => (
            <>
              {r.nama}
              {r.nip && <span className="block text-xs font-normal text-muted-foreground">NIP {r.nip}</span>}
            </>
          ),
        },
        { key: "kode", label: "Kode", urut: true, isi: (r) => r.kode },
        {
          key: "jp",
          label: "JP ditugaskan",
          isi: (r) => (
            <span className={cn(r.jpDitugaskan !== r.targetJp && "font-semibold text-kapur-teks")}>
              {r.jpDitugaskan} dari {r.targetJp}
              {r.jpDitugaskan !== r.targetJp && (
                <span className="block text-xs font-normal">
                  {r.jpDitugaskan < r.targetJp ? `kurang ${r.targetJp - r.jpDitugaskan}` : `lebih ${r.jpDitugaskan - r.targetJp}`} JP
                </span>
              )}
            </span>
          ),
        },
        { key: "maxJp", label: "Batas maksimal", urut: true, isi: (r) => `${r.maxJp} JP` },
        { key: "maxJpHari", label: "Batas per hari", isi: (r) => (r.maxJpHari ? `${r.maxJpHari} JP` : "Ikut jam sekolah") },
      ]}
      aksiBaris={(r) => <TombolKetersediaan tipe="GURU" id={r.id} nama={r.nama} />}
    />
  );
}
