import { ApiError, api, idDari } from "@/lib/api-handler";
import { SUMBER, jenisDari } from "@/lib/master";
import { db } from "@/lib/db";
import { skemaMaster } from "@/lib/validations/master";

export const PUT = api("data.kelola", async ({ req, params }) => {
  const jenis = jenisDari(params.jenis);
  const id = idDari(params.id);
  const data = skemaMaster[jenis].parse(await req.json());
  if (jenis === "guru") {
    const { jp } = await db().orm.public.Penugasan.where({ guruId: id }).aggregate((a) => ({ jp: a.sum("jp") }));
    const maks = (data as unknown as { maxJp: number }).maxJp;
    if ((jp ?? 0) > maks)
      throw new ApiError(400, `Guru ini sudah ditugaskan ${jp} JP. Kurangi penugasan sebelum menurunkan batas ke ${maks} JP.`);
  }
  return { data: await SUMBER[jenis].ubah(id, data) };
});

export const DELETE = api("data.kelola", async ({ params }) => {
  const jenis = jenisDari(params.jenis);
  const id = idDari(params.id);
  const tipe = ({ guru: "GURU", kelas: "KELAS", lab: "LAB" } as const)[jenis as "guru" | "kelas" | "lab"];
  await db().transaction(async (tx) => {
    if (tipe) await tx.orm.public.Larangan.where({ tipe, refId: id }).deleteAll();
    const koleksi = (
      {
        jurusan: tx.orm.public.Jurusan,
        guru: tx.orm.public.Guru,
        kelas: tx.orm.public.Kelas,
        lab: tx.orm.public.Lab,
        mapel: tx.orm.public.Mapel,
      }[jenis] as any
    );
    await koleksi.where({ id }).deleteFirst();
  });
});
