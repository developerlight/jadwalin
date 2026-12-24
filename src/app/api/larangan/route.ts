import * as z from "zod";
import { api } from "@/lib/api-handler";
import { ambilHari } from "@/lib/data";
import { db } from "@/lib/db";

const sumber = z.object({ tipe: z.enum(["GURU", "KELAS", "LAB"]), refId: z.coerce.number().int().positive() });
const isi = sumber.extend({
  slot: z.array(z.object({ hari: z.number().int().min(1).max(7), jpKe: z.number().int().min(1).max(30) })),
});

export const GET = api("data.lihat", async ({ req }) => {
  const { tipe, refId } = sumber.parse(Object.fromEntries(req.nextUrl.searchParams));
  const [hari, slot] = await Promise.all([
    ambilHari(),
    db().orm.public.Larangan.select("hari", "jpKe").where({ tipe, refId }).all(),
  ]);
  return { hari, slot };
});

export const PUT = api("data.kelola", async ({ req }) => {
  const { tipe, refId, slot } = isi.parse(await req.json());
  await db().transaction(async (tx) => {
    await tx.orm.public.Larangan.where({ tipe, refId }).deleteAll();
    // skipDuplicates dari Prisma lama: baris dobel dalam daftar tidak ditulis dua kali.
    const unik = [...new Map(slot.map((s) => [`${s.hari}:${s.jpKe}`, s])).values()];
    if (unik.length)
      await tx.orm.public.Larangan.createAll(unik.map((s) => ({ tipe, refId, hari: s.hari, jpKe: s.jpKe })));
  });
});
