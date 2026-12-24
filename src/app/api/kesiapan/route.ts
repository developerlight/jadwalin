import { api } from "@/lib/api-handler";
import { ambilMasalah } from "@/lib/data";
import { db } from "@/lib/db";
import { cekKesiapan } from "@/lib/engine";

export const GET = api("data.lihat", async () => {
  const [m, jurusan] = await Promise.all([
    ambilMasalah(),
    db().orm.public.Jurusan.aggregate((a) => ({ n: a.count() })),
  ]);
  return {
    temuan: cekKesiapan(m),
    jumlah: {
      hari: m.hari.length,
      jurusan: jurusan.n,
      guru: m.guru.length,
      kelas: m.kelas.length,
      mapel: m.mapel.length,
      lab: m.lab.length,
      penugasan: m.tugas.length,
      jp: m.tugas.reduce((n, t) => n + t.jp, 0),
    },
  };
});
