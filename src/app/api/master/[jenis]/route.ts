import { api } from "@/lib/api-handler";
import { SUMBER, daftarMaster, jenisDari } from "@/lib/master";
import { skemaMaster } from "@/lib/validations/master";

export const GET = api("data.lihat", async ({ req, params }) => daftarMaster(jenisDari(params.jenis), req.nextUrl.searchParams));

export const POST = api("data.kelola", async ({ req, params }) => {
  const jenis = jenisDari(params.jenis);
  const data = skemaMaster[jenis].parse(await req.json());
  return { data: await SUMBER[jenis].delegate.create({ data: SUMBER[jenis].simpan(data, false) }) };
});
