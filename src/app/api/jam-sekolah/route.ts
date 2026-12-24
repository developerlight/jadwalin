import * as z from "zod";
import { ApiError, api } from "@/lib/api-handler";
import { NAMA_HARI, keMenit } from "@/lib/engine";
import { prisma } from "@/lib/prisma";
import { skemaHari } from "@/lib/validations/master";

export const GET = api("data.lihat", async () => ({ data: await prisma.hariSekolah.findMany({ orderBy: { hari: "asc" } }) }));

export const PUT = api("data.kelola", async ({ req }) => {
  const hari = z.array(skemaHari).length(7).parse(await req.json());
  for (const h of hari) {
    if (h.aktif && !h.slots.some((s) => s.tipe === "JP")) throw new ApiError(400, `${NAMA_HARI[h.hari]} aktif tetapi belum punya JP`);
    if (keMenit(h.jamMulai) + h.slots.reduce((n, s) => n + s.durasi, 0) > 24 * 60)
      throw new ApiError(400, `Jadwal ${NAMA_HARI[h.hari]} melewati tengah malam`);
  }
  await prisma.$transaction(
    hari.map(({ hari, ...d }) => prisma.hariSekolah.upsert({ where: { hari }, update: d, create: { hari, ...d } })),
  );
});
