import { api } from "@/lib/api-handler";
import { ambilMasalah } from "@/lib/data";
import { Konteks } from "@/lib/engine";
import { pastikanBatasGuru } from "@/lib/penugasan";
import { db } from "@/lib/db";
import { skemaPenugasan } from "@/lib/validations/master";

export const GET = api("data.lihat", async () => {
  const m = await ambilMasalah();
  const ctx = new Konteks(m);
  return {
    tugas: m.tugas,
    guru: m.guru,
    mapel: m.mapel,
    kelas: m.kelas.map((k) => ({ ...k, kapasitas: ctx.kapasitas("KELAS", k.id) })),
  };
});

export const POST = api("data.kelola", async ({ req }) => {
  const data = skemaPenugasan.parse(await req.json());
  return db().transaction(async (tx) => {
    const ada = await tx.orm.public.Penugasan.create(data);
    await pastikanBatasGuru(tx, data.guruId);
    return { data: ada };
  });
});
