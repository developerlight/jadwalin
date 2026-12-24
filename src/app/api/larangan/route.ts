import * as z from "zod";
import { api } from "@/lib/api-handler";
import { ambilHari } from "@/lib/data";
import { prisma } from "@/lib/prisma";

const sumber = z.object({ tipe: z.enum(["GURU", "KELAS", "LAB"]), refId: z.coerce.number().int().positive() });
const isi = sumber.extend({
  slot: z.array(z.object({ hari: z.number().int().min(1).max(7), jpKe: z.number().int().min(1).max(30) })),
});

export const GET = api("data.lihat", async ({ req }) => {
  const { tipe, refId } = sumber.parse(Object.fromEntries(req.nextUrl.searchParams));
  const [hari, slot] = await Promise.all([
    ambilHari(),
    prisma.larangan.findMany({ where: { tipe, refId }, select: { hari: true, jpKe: true } }),
  ]);
  return { hari, slot };
});

export const PUT = api("data.kelola", async ({ req }) => {
  const { tipe, refId, slot } = isi.parse(await req.json());
  await prisma.$transaction([
    prisma.larangan.deleteMany({ where: { tipe, refId } }),
    prisma.larangan.createMany({ data: slot.map((s) => ({ tipe, refId, ...s })), skipDuplicates: true }),
  ]);
});
