import { api } from "@/lib/api-handler";
import { ambilPengaturan } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { skemaPengaturan } from "@/lib/validations/master";

export const GET = api("data.lihat", async () => ({ data: await ambilPengaturan() }));

export const PUT = api("data.kelola", async ({ req }) => {
  const data = skemaPengaturan.parse(await req.json());
  return { data: await prisma.pengaturanSekolah.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } }) };
});
