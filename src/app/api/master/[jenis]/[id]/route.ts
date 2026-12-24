import { ApiError, api, idDari } from "@/lib/api-handler";
import { SUMBER, jenisDari } from "@/lib/master";
import { prisma } from "@/lib/prisma";
import { skemaMaster } from "@/lib/validations/master";

export const PUT = api("data.kelola", async ({ req, params }) => {
  const jenis = jenisDari(params.jenis);
  const id = idDari(params.id);
  const data = skemaMaster[jenis].parse(await req.json());
  if (jenis === "guru") {
    const { _sum } = await prisma.penugasan.aggregate({ where: { guruId: id }, _sum: { jp: true } });
    const maks = (data as unknown as { maxJp: number }).maxJp;
    if ((_sum.jp ?? 0) > maks)
      throw new ApiError(400, `Guru ini sudah ditugaskan ${_sum.jp} JP. Kurangi penugasan sebelum menurunkan batas ke ${maks} JP.`);
  }
  return { data: await SUMBER[jenis].delegate.update({ where: { id }, data: SUMBER[jenis].simpan(data, true) }) };
});

export const DELETE = api("data.kelola", async ({ params }) => {
  const jenis = jenisDari(params.jenis);
  const id = idDari(params.id);
  const tipe = ({ guru: "GURU", kelas: "KELAS", lab: "LAB" } as const)[jenis as "guru" | "kelas" | "lab"];
  await prisma.$transaction(async (tx) => {
    if (tipe) await tx.larangan.deleteMany({ where: { tipe, refId: id } });
    await (tx as any)[jenis].delete({ where: { id } });
  });
});
