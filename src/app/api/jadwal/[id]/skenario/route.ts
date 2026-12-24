import * as z from "zod";
import { ApiError, api, idDari } from "@/lib/api-handler";
import { ambilJadwal } from "@/lib/data";
import { cariSkenario } from "@/lib/engine";

const skema = z.object({
  blokId: z.number().int(),
  hari: z.number().int().min(1).max(7),
  mulai: z.number().int().min(1),
  labId: z.number().int().nullable().optional(),
  versi: z.number().int(),
});

export const POST = api("jadwal.kelola", async ({ req, params }) => {
  const minta = skema.parse(await req.json());
  const isi = await ambilJadwal(idDari(params.id));
  if (!isi) throw new ApiError(404, "Jadwal tidak ditemukan");
  if (isi.jadwal.status !== "DRAFT") throw new ApiError(400, "Hanya jadwal draf yang bisa diubah");
  if (isi.jadwal.versi !== minta.versi) throw new ApiError(409, "Jadwal baru saja berubah. Muat ulang halaman ini.");
  const b = isi.bloks.find((x) => x.id === minta.blokId);
  if (!b) throw new ApiError(404, "Jadwal yang dipilih tidak ditemukan");
  if (b.terkunci) throw new ApiError(400, "Jadwal ini terkunci. Buka kuncinya sebelum memindahkan.");
  return cariSkenario(isi.masalah, isi.bloks, minta, { detik: 5, sinyal: req.signal });
});
