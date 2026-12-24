import * as z from "zod";
import { api } from "@/lib/api-handler";
import { pastikanBatasGuru } from "@/lib/penugasan";
import { db } from "@/lib/db";

const skema = z.object({ dariKelasId: z.number().int().positive(), keKelasId: z.number().int().positive() });

/** Menyalin penugasan yang mapelnya belum ada di kelas tujuan. */
export const POST = api("data.kelola", async ({ req }) => {
  const { dariKelasId, keKelasId } = skema.parse(await req.json());
  return db().transaction(async (tx) => {
    const [asal, tujuan] = await Promise.all([
      tx.orm.public.Penugasan.where({ kelasId: dariKelasId }).all(),
      tx.orm.public.Penugasan.where({ kelasId: keKelasId }).all(),
    ]);
    const baru = asal.filter((a) => !tujuan.some((t) => t.mapelId === a.mapelId));
    if (baru.length)
      await tx.orm.public.Penugasan.createAll(
        baru.map(({ guruId, mapelId, jp }) => ({ guruId, mapelId, jp, kelasId: keKelasId })),
      );
    for (const guruId of [...new Set(baru.map((b) => b.guruId))].sort((a, b) => a - b)) await pastikanBatasGuru(tx, guruId);
    return { jumlah: baru.length };
  });
});
