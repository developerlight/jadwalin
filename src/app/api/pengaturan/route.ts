import { api } from "@/lib/api-handler";
import { ambilPengaturan } from "@/lib/data";
import { db } from "@/lib/db";
import { skemaPengaturan } from "@/lib/validations/master";

export const GET = api("data.lihat", async () => ({ data: await ambilPengaturan() }));

export const PUT = api("data.kelola", async ({ req }) => {
  const data = skemaPengaturan.parse(await req.json());
  return { data: await db().orm.public.PengaturanSekolah.upsert({ create: { id: 1, ...data }, update: data }) };
});
