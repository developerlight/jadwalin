import { api, idDari } from "@/lib/api-handler";
import { pastikanBatasGuru } from "@/lib/penugasan";
import { db } from "@/lib/db";
import { skemaPenugasan } from "@/lib/validations/master";

export const PUT = api("data.kelola", async ({ req, params }) => {
  const data = skemaPenugasan.parse(await req.json());
  return db().transaction(async (tx) => {
    const hasil = await tx.orm.public.Penugasan.where({ id: idDari(params.id) }).updateFirst(data);
    await pastikanBatasGuru(tx, data.guruId);
    return { data: hasil };
  });
});

export const DELETE = api("data.kelola", async ({ params }) => {
  await db().orm.public.Penugasan.where({ id: idDari(params.id) }).deleteFirst();
});
