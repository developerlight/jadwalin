import { api, idDari } from "@/lib/api-handler";
import { pastikanBatasGuru } from "@/lib/penugasan";
import { prisma } from "@/lib/prisma";
import { skemaPenugasan } from "@/lib/validations/master";

export const PUT = api("data.kelola", async ({ req, params }) => {
  const data = skemaPenugasan.parse(await req.json());
  return prisma.$transaction(async (tx) => {
    const hasil = await tx.penugasan.update({ where: { id: idDari(params.id) }, data });
    await pastikanBatasGuru(tx, data.guruId);
    return { data: hasil };
  });
});

export const DELETE = api("data.kelola", async ({ params }) => {
  await prisma.penugasan.delete({ where: { id: idDari(params.id) } });
});
