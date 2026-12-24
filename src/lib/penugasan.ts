import { ApiError } from "@/lib/api-handler";
import { db } from "@/lib/db";
import type { Contract } from "@/prisma/contract";
import type { PostgresClient } from "@prisma/orm-postgres/runtime";

/** Konteks transaksi Prisma ORM 8. */
export type Tx = Parameters<Parameters<PostgresClient<Contract>["transaction"]>[0]>[0];

/** Menolak penugasan yang membuat JP guru melewati batas maksimal mingguan. */
export async function pastikanBatasGuru(tx: Tx, guruId: number) {
  // Kunci baris guru supaya dua penugasan bersamaan tidak lolos bersama.
  const guru = await tx.orm.public.Guru.where({ id: guruId }).forUpdate().first();
  if (!guru) throw new ApiError(404, "Data tidak ditemukan");
  const jumlah = await tx.orm.public.Penugasan.where({ guruId }).aggregate((a) => ({ jp: a.sum("jp") }));
  const jp = jumlah.jp ?? 0;
  if (jp > guru.maxJp)
    throw new ApiError(400, `${guru.nama} akan mengajar ${jp} JP, melewati batas maksimal ${guru.maxJp} JP per minggu.`);
}
