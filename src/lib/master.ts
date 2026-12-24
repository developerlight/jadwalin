import * as z from "zod";
import { ApiError } from "@/lib/api-handler";
import { prisma } from "@/lib/prisma";
import { skemaMaster, type JenisMaster } from "@/lib/validations/master";

const cari = (q: string, kolom: string[]) =>
  q ? { OR: kolom.map((k) => ({ [k]: { contains: q, mode: "insensitive" } })) } : {};
const sambung = (ids: number[]) => ids.map((id) => ({ id }));

const pesanJurusan = "Saringan jurusan tidak dikenal. Pilih jurusan dari daftar.";
const idJurusan = z
  .string()
  .regex(/^[1-9]\d*$/, pesanJurusan)
  .transform(Number)
  .refine((n) => n <= 2147483647, pesanJurusan)
  .optional();
const yaTidak = (label: string) =>
  z.enum(["1", "0"], { error: `Saringan ${label} tidak dikenal. Isi 1 atau 0, atau kosongkan.` }).optional();

const jumlahJp = (penugasan: { jp: number }[]) => penugasan.reduce((n, p) => n + p.jp, 0);

/** Guru yang jumlah JP penugasannya sama (atau belum sama) dengan target. Prisma tidak bisa membandingkan keduanya di `where`. */
async function guruMenurutTarget(sama: boolean) {
  const guru = await prisma.guru.findMany({ select: { id: true, targetJp: true, penugasan: { select: { jp: true } } } });
  return guru.filter((g) => (jumlahJp(g.penugasan) === g.targetJp) === sama).map((g) => g.id);
}

interface Sumber {
  delegate: any;
  kolomCari: string[];
  urut: string[];
  include?: object;
  /** Saringan tambahan dari parameter URL, menghasilkan `where` Prisma. */
  saring?: z.ZodType<object>;
  simpan: (data: any, ubah: boolean) => object;
  keluar?: (r: any) => object;
}

export const SUMBER: Record<JenisMaster, Sumber> = {
  jurusan: {
    delegate: prisma.jurusan,
    kolomCari: ["kode", "nama"],
    urut: ["kode", "nama"],
    include: { _count: { select: { kelas: true } } },
    simpan: (d) => d,
  },
  guru: {
    delegate: prisma.guru,
    kolomCari: ["kode", "nama", "nip"],
    urut: ["kode", "nama", "targetJp", "maxJp"],
    include: { penugasan: { select: { jp: true } } },
    saring: z
      .object({ sesuai: yaTidak("kesesuaian target") })
      .transform(async ({ sesuai }) => (sesuai ? { id: { in: await guruMenurutTarget(sesuai === "1") } } : {})),
    simpan: (d) => d,
    keluar: ({ penugasan, ...r }) => ({ ...r, jpDitugaskan: jumlahJp(penugasan) }),
  },
  kelas: {
    delegate: prisma.kelas,
    kolomCari: ["nama", "tingkat"],
    urut: ["nama", "tingkat"],
    include: {
      jurusan: { select: { kode: true, nama: true } },
      waliKelas: { select: { nama: true } },
      penugasan: { select: { jp: true } },
    },
    saring: z.object({
      jurusanId: idJurusan,
      tingkat: z.string().max(10, "Saringan tingkat maksimal 10 karakter.").optional(),
    }),
    simpan: (d) => d,
    keluar: ({ penugasan, ...r }) => ({ ...r, jpDitugaskan: jumlahJp(penugasan) }),
  },
  lab: {
    delegate: prisma.lab,
    kolomCari: ["kode", "nama"],
    urut: ["kode", "nama"],
    include: { jurusan: { select: { id: true, kode: true } }, kelas: { select: { id: true, nama: true } } },
    // Lab yang bisa dipakai jurusan itu, mengikuti aturan lab di mesin jadwal.
    saring: z.object({ jurusanId: idJurusan }).transform(({ jurusanId: id }) =>
      id
        ? {
            OR: [
              { jurusan: { some: { id } } },
              { kelas: { some: { jurusanId: id } } },
              { jurusan: { none: {} }, kelas: { none: {} } },
            ],
          }
        : {},
    ),
    simpan: ({ jurusanIds, kelasIds, ...d }, ubah) => ({
      ...d,
      jurusan: { [ubah ? "set" : "connect"]: sambung(jurusanIds) },
      kelas: { [ubah ? "set" : "connect"]: sambung(kelasIds) },
    }),
    keluar: (r) => ({ ...r, jurusanIds: r.jurusan.map((x: any) => x.id), kelasIds: r.kelas.map((x: any) => x.id) }),
  },
  mapel: {
    delegate: prisma.mapel,
    kolomCari: ["kode", "nama"],
    urut: ["kode", "nama", "prioritas", "durasiIdeal"],
    include: { lab: { select: { id: true, nama: true } } },
    saring: z
      .object({
        prioritas: z
          .enum(["TINGGI", "SEDANG", "RENDAH"], {
            error: "Saringan prioritas tidak dikenal. Pilih TINGGI, SEDANG, atau RENDAH.",
          })
          .optional(),
        butuhLab: yaTidak("kebutuhan lab"),
      })
      .transform(({ prioritas, butuhLab }) => ({ prioritas, butuhLab: butuhLab && butuhLab === "1" })),
    simpan: ({ labIds, ...d }, ubah) => ({
      ...d,
      lab: { [ubah ? "set" : "connect"]: sambung(d.butuhLab ? labIds : []) },
    }),
    keluar: (r) => ({ ...r, labIds: r.lab.map((x: any) => x.id) }),
  },
};

export function jenisDari(teks: string): JenisMaster {
  if (!Object.hasOwn(skemaMaster, teks)) throw new ApiError(404, "Data tidak ditemukan");
  return teks as JenisMaster;
}

export async function daftarMaster(jenis: JenisMaster, q: URLSearchParams) {
  const s = SUMBER[jenis];
  // Parameter kosong dianggap tidak diisi.
  const isian = Object.fromEntries([...q].filter(([, v]) => v !== ""));
  const where = { AND: [cari(q.get("search")?.trim() ?? "", s.kolomCari), (await s.saring?.parseAsync(isian)) ?? {}] };
  const sortBy = s.urut.includes(q.get("sortBy") ?? "") ? q.get("sortBy")! : s.urut.includes("nama") ? "nama" : s.urut[0];
  const orderBy = { [sortBy]: q.get("sortOrder") === "desc" ? "desc" : "asc" };
  const semua = q.get("semua") === "1";
  const page = Math.max(1, Number(q.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.get("limit")) || 10));
  const [total, data] = await Promise.all([
    s.delegate.count({ where }),
    s.delegate.findMany({ where, orderBy, include: s.include, ...(semua ? {} : { skip: (page - 1) * limit, take: limit }) }),
  ]);
  return {
    success: true,
    data: s.keluar ? data.map(s.keluar) : data,
    pagination: { page, pageSize: limit, total, totalPages: Math.ceil(total / limit) },
  };
}
