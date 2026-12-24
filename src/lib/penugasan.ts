import { ApiError } from "@/lib/api-handler";
import type { Prisma } from "@/generated/prisma/client";

/** Menolak penugasan yang membuat JP guru melewati batas maksimal mingguan. */
export async function pastikanBatasGuru(tx: Prisma.TransactionClient, guruId: number) {
  // Kunci baris guru supaya dua penugasan bersamaan tidak lolos bersama.
  await tx.$queryRaw`SELECT id FROM "Guru" WHERE id = ${guruId} FOR UPDATE`;
  const guru = await tx.guru.findUniqueOrThrow({ where: { id: guruId } });
  const { _sum } = await tx.penugasan.aggregate({ where: { guruId }, _sum: { jp: true } });
  const jp = _sum.jp ?? 0;
  if (jp > guru.maxJp)
    throw new ApiError(400, `${guru.nama} akan mengajar ${jp} JP, melewati batas maksimal ${guru.maxJp} JP per minggu.`);
}
