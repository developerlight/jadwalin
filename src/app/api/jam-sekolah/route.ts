import * as z from "zod";
import { ApiError, api } from "@/lib/api-handler";
import { NAMA_HARI, keMenit } from "@/lib/engine";
import { db } from "@/lib/db";
import { skemaHari } from "@/lib/validations/master";

export const GET = api("data.lihat", async () => ({
  data: await db().orm.public.HariSekolah.orderBy((h) => h.hari.asc()).all(),
}));

export const PUT = api("data.kelola", async ({ req }) => {
  const hari = z.array(skemaHari).length(7).parse(await req.json());
  for (const h of hari) {
    if (h.aktif && !h.slots.some((s) => s.tipe === "JP")) throw new ApiError(400, `${NAMA_HARI[h.hari]} aktif tetapi belum punya JP`);
    if (keMenit(h.jamMulai) + h.slots.reduce((n, s) => n + s.durasi, 0) > 24 * 60)
      throw new ApiError(400, `Jadwal ${NAMA_HARI[h.hari]} melewati tengah malam`);
  }
  await db().transaction(async (tx) => {
    for (const { hari: h, ...d } of hari) {
      await tx.orm.public.HariSekolah.upsert({ create: { hari: h, ...d }, update: d });
    }
  });
});
