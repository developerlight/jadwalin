import * as z from "zod";
import { and, or, orderByField } from "@prisma/orm-postgres/orm-client";
import { ApiError } from "@/lib/api-handler";
import { db } from "@/lib/db";
import { skemaMaster, type JenisMaster } from "@/lib/validations/master";

const cariIl = (teks: string) => `%${teks}%`;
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

/** Guru yang jumlah JP penugasannya sama (atau belum sama) dengan target. */
async function guruMenurutTarget(sama: boolean) {
  const guru = await db()
    .orm.public.Guru.select("id", "targetJp")
    .include("penugasan", (p) => p.select("jp"))
    .all();
  return guru.filter((g) => (jumlahJp(g.penugasan) === g.targetJp) === sama).map((g) => g.id);
}

interface OpsiDaftar {
  search: string;
  semua: boolean;
  halaman: number;
  limit: number;
  sortBy: string;
  arah: "asc" | "desc";
  isian: Record<string, string>;
}

interface Sumber {
  kolomCari: string[];
  urut: string[];
  /** Membaca daftar dengan pencarian, saringan, urutan, dan halaman. */
  daftar: (o: OpsiDaftar) => Promise<{ data: unknown[]; total: number }>;
  /** Menyimpan data baru. */
  buat: (data: unknown) => Promise<unknown>;
  /** Mengubah data yang sudah ada. */
  ubah: (id: number, data: unknown) => Promise<unknown>;
}

export const SUMBER: Record<JenisMaster, Sumber> = {
  jurusan: {
    kolomCari: ["kode", "nama"],
    urut: ["kode", "nama"],
    daftar: async (o) => {
      const d = db();
      const saringan = (c: typeof d.orm.public.Jurusan) =>
        o.search ? c.where((r) => or(r.kode.ilike(cariIl(o.search)), r.nama.ilike(cariIl(o.search)))) : c;
      const { n: total } = await saringan(d.orm.public.Jurusan).aggregate((a) => ({ n: a.count() }));
      let baris = saringan(d.orm.public.Jurusan)
        .orderBy(orderByField(d.orm.public.Jurusan, o.sortBy, o.arah, ["kode", "nama"]))
        .include("kelas", (k) => k.count());
      if (!o.semua) baris = baris.offset((o.halaman - 1) * o.limit).limit(o.limit);
      const data = await baris.all();
      return { data: data.map(({ kelas, ...r }) => ({ ...r, _count: { kelas } })), total };
    },
    buat: (data) => db().orm.public.Jurusan.create(data as { kode: string; nama: string }),
    ubah: (id, data) => db().orm.public.Jurusan.where({ id }).updateFirst(data as { kode: string; nama: string }),
  },
  guru: {
    kolomCari: ["kode", "nama", "nip"],
    urut: ["kode", "nama", "targetJp", "maxJp"],
    daftar: async (o) => {
      const d = db();
      const sesuai = yaTidak("kesesuaian target").safeParse(o.isian.sesuai);
      let idSesuai: number[] | undefined;
      if (sesuai.success && sesuai.data) idSesuai = await guruMenurutTarget(sesuai.data === "1");
      const saringan = (c: typeof d.orm.public.Guru) => {
        let r = c;
        if (o.search)
          r = r.where((g) => or(g.kode.ilike(cariIl(o.search)), g.nama.ilike(cariIl(o.search)), g.nip.ilike(cariIl(o.search))));
        if (idSesuai) r = r.where((g) => g.id.in(idSesuai));
        return r;
      };
      const { n: total } = await saringan(d.orm.public.Guru).aggregate((a) => ({ n: a.count() }));
      let baris = saringan(d.orm.public.Guru)
        .orderBy(orderByField(d.orm.public.Guru, o.sortBy, o.arah, ["kode", "nama", "targetJp", "maxJp"]))
        .include("penugasan", (p) => p.select("jp"));
      if (!o.semua) baris = baris.offset((o.halaman - 1) * o.limit).limit(o.limit);
      const data = await baris.all();
      return {
        data: data.map(({ penugasan, ...r }) => ({ ...r, jpDitugaskan: jumlahJp(penugasan) })),
        total,
      };
    },
    buat: (data) => db().orm.public.Guru.create(data as any),
    ubah: (id, data) => db().orm.public.Guru.where({ id }).updateFirst(data as any),
  },
  kelas: {
    kolomCari: ["nama", "tingkat"],
    urut: ["nama", "tingkat"],
    daftar: async (o) => {
      const d = db();
      const saring = z.object({
        jurusanId: idJurusan,
        tingkat: z.string().max(10, "Saringan tingkat maksimal 10 karakter.").optional(),
      }).safeParse(o.isian);
      const jurusanId = saring.success ? saring.data.jurusanId : undefined;
      const tingkat = saring.success ? saring.data.tingkat : undefined;
      const saringan = (c: typeof d.orm.public.Kelas) => {
        let r = c;
        if (o.search) r = r.where((k) => or(k.nama.ilike(cariIl(o.search)), k.tingkat.ilike(cariIl(o.search))));
        if (jurusanId !== undefined) r = r.where({ jurusanId });
        if (tingkat) r = r.where({ tingkat });
        return r;
      };
      const { n: total } = await saringan(d.orm.public.Kelas).aggregate((a) => ({ n: a.count() }));
      let baris = saringan(d.orm.public.Kelas)
        .orderBy(orderByField(d.orm.public.Kelas, o.sortBy, o.arah, ["nama", "tingkat"]))
        .include("jurusan", (j) => j.select("kode", "nama"))
        .include("waliKelas", (w) => w.select("nama"))
        .include("penugasan", (p) => p.select("jp"));
      if (!o.semua) baris = baris.offset((o.halaman - 1) * o.limit).limit(o.limit);
      const data = await baris.all();
      return {
        data: data.map(({ penugasan, ...r }) => ({ ...r, jpDitugaskan: jumlahJp(penugasan) })),
        total,
      };
    },
    buat: (data) => db().orm.public.Kelas.create(data as any),
    ubah: (id, data) => db().orm.public.Kelas.where({ id }).updateFirst(data as any),
  },
  lab: {
    kolomCari: ["kode", "nama"],
    urut: ["kode", "nama"],
    daftar: async (o) => {
      const d = db();
      const saring = z.object({ jurusanId: idJurusan }).safeParse(o.isian);
      const jurusanId = saring.success ? saring.data.jurusanId : undefined;
      // Lab yang bisa dipakai jurusan itu, mengikuti aturan lab di mesin jadwal.
      const saringan = (c: typeof d.orm.public.Lab) => {
        let r = c;
        if (o.search) r = r.where((l) => or(l.kode.ilike(cariIl(o.search)), l.nama.ilike(cariIl(o.search))));
        if (jurusanId !== undefined)
          r = r.where((l) =>
            or(
              l.jurusan.some({ id: jurusanId }),
              l.kelas.some((k) => k.jurusanId.eq(jurusanId)),
              and(l.jurusan.none(), l.kelas.none()),
            ),
          );
        return r;
      };
      const { n: total } = await saringan(d.orm.public.Lab).aggregate((a) => ({ n: a.count() }));
      let baris = saringan(d.orm.public.Lab)
        .orderBy(orderByField(d.orm.public.Lab, o.sortBy, o.arah, ["kode", "nama"]))
        .include("jurusan", (j) => j.select("id", "kode"))
        .include("kelas", (k) => k.select("id", "nama"));
      if (!o.semua) baris = baris.offset((o.halaman - 1) * o.limit).limit(o.limit);
      const data = await baris.all();
      return {
        data: data.map((r) => ({
          ...r,
          jurusanIds: r.jurusan.map((x) => x.id),
          kelasIds: r.kelas.map((x) => x.id),
        })),
        total,
      };
    },
    buat: (data) => {
      const { jurusanIds, kelasIds, ...d } = data as { jurusanIds: number[]; kelasIds: number[] };
      return db().orm.public.Lab.create({
        ...(d as any),
        ...d,
        jurusan: (j) => j.connect(sambung(jurusanIds)),
        kelas: (k) => k.connect(sambung(kelasIds)),
      });
    },
    ubah: (id, data) => {
      const { jurusanIds, kelasIds, ...d } = data as { jurusanIds: number[]; kelasIds: number[] };
      return db().transaction(async (tx) => {
        const r = await tx.orm.public.Lab.where({ id }).updateFirst(d);
        await tx.orm.public.JurusanToLab.where({ B: id }).deleteAll();
        await tx.orm.public.KelasToLab.where({ B: id }).deleteAll();
        if (jurusanIds.length)
          await tx.orm.public.JurusanToLab.createAll(jurusanIds.map((A) => ({ A, B: id })));
        if (kelasIds.length)
          await tx.orm.public.KelasToLab.createAll(kelasIds.map((A) => ({ A, B: id })));
        return r;
      });
    },
  },
  mapel: {
    kolomCari: ["kode", "nama"],
    urut: ["kode", "nama", "prioritas", "durasiIdeal"],
    daftar: async (o) => {
      const d = db();
      const saring = z
        .object({
          prioritas: z
            .enum(["TINGGI", "SEDANG", "RENDAH"], {
              error: "Saringan prioritas tidak dikenal. Pilih TINGGI, SEDANG, atau RENDAH.",
            })
            .optional(),
          butuhLab: yaTidak("kebutuhan lab"),
        })
        .safeParse(o.isian);
      const prioritas = saring.success ? saring.data.prioritas : undefined;
      const butuhLab = saring.success && saring.data.butuhLab ? saring.data.butuhLab === "1" : undefined;
      const saringan = (c: typeof d.orm.public.Mapel) => {
        let r = c;
        if (o.search) r = r.where((m) => or(m.kode.ilike(cariIl(o.search)), m.nama.ilike(cariIl(o.search))));
        if (prioritas) r = r.where({ prioritas });
        if (butuhLab !== undefined) r = r.where({ butuhLab });
        return r;
      };
      const { n: total } = await saringan(d.orm.public.Mapel).aggregate((a) => ({ n: a.count() }));
      let baris = saringan(d.orm.public.Mapel)
        .orderBy(orderByField(d.orm.public.Mapel, o.sortBy, o.arah, ["kode", "nama", "prioritas", "durasiIdeal"]))
        .include("lab", (l) => l.select("id", "nama"));
      if (!o.semua) baris = baris.offset((o.halaman - 1) * o.limit).limit(o.limit);
      const data = await baris.all();
      return { data: data.map((r) => ({ ...r, labIds: r.lab.map((x) => x.id) })), total };
    },
    buat: (data) => {
      const { labIds, ...d } = data as { labIds: number[]; butuhLab: boolean };
      return db().orm.public.Mapel.create({
        ...(d as any),
        ...d,
        lab: (l) => l.connect(sambung(d.butuhLab ? labIds : [])),
      });
    },
    ubah: (id, data) => {
      const { labIds, ...d } = data as { labIds: number[]; butuhLab: boolean };
      return db().transaction(async (tx) => {
        const r = await tx.orm.public.Mapel.where({ id }).updateFirst(d);
        await tx.orm.public.LabToMapel.where({ B: id }).deleteAll();
        if (d.butuhLab && labIds.length)
          await tx.orm.public.LabToMapel.createAll(labIds.map((A) => ({ A, B: id })));
        return r;
      });
    },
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
  const sortBy = s.urut.includes(q.get("sortBy") ?? "") ? q.get("sortBy")! : s.urut.includes("nama") ? "nama" : s.urut[0];
  const arah = q.get("sortOrder") === "desc" ? "desc" : "asc";
  const semua = q.get("semua") === "1";
  const halaman = Math.max(1, Number(q.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.get("limit")) || 10));
  const { data, total } = await s.daftar({ search: q.get("search")?.trim() ?? "", semua, halaman, limit, sortBy, arah, isian });
  return {
    success: true,
    data,
    pagination: { page: halaman, pageSize: limit, total, totalPages: Math.ceil(total / limit) },
  };
}
