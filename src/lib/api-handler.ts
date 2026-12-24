import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import "@/lib/zod-id";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: Record<string, unknown>,
  ) {
    super(message);
  }
}

interface Ctx {
  req: NextRequest;
  user: { id: string; nama: string };
  params: Record<string, string>;
}

type Penangan = (ctx: Ctx) => Promise<unknown>;

/** Membungkus route: cek login dan izin, lalu ubah error menjadi pesan yang bisa dibaca pengguna. */
export function api(izin: string, penangan: Penangan) {
  return async (req: NextRequest, konteks: { params: Promise<any> }) => {
    try {
      const session = await auth();
      if (!session?.user?.id) throw new ApiError(401, "Silakan login lebih dulu");
      const akun = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { status: true, deletedAt: true, name: true, username: true },
      });
      if (!akun || !akun.status || akun.deletedAt) throw new ApiError(403, "Akun tidak aktif. Hubungi administrator.");
      if (!(await hasPermission(session.user.id, izin)))
        throw new ApiError(403, "Anda tidak punya izin untuk tindakan ini");
      const hasil = await penangan({
        req,
        user: { id: session.user.id, nama: akun.name ?? akun.username },
        params: (await konteks.params) ?? {},
      });
      return hasil instanceof Response ? hasil : NextResponse.json(hasil ?? { success: true });
    } catch (e) {
      return keRespons(e);
    }
  };
}

export function keRespons(e: unknown): NextResponse {
  if (e instanceof ApiError) return NextResponse.json({ error: e.message, ...e.data }, { status: e.status });
  if (e instanceof ZodError)
    return NextResponse.json({ error: e.issues[0]?.message ?? "Data tidak valid", issues: e.issues }, { status: 400 });
  if (e instanceof SyntaxError) return NextResponse.json({ error: "Format data tidak valid" }, { status: 400 });
  const kode = (e as { code?: string })?.code;
  // PostgreSQL 18 mengirim 23001 untuk RESTRICT, yang belum dipetakan Prisma ke P2003.
  const kodePg = (e as { cause?: { originalCode?: string } })?.cause?.originalCode;
  if (kode === "P2002") return NextResponse.json({ error: "Data dengan kode atau nama yang sama sudah ada" }, { status: 409 });
  if (kode === "P2003" || kodePg === "23001" || kodePg === "23503")
    return NextResponse.json(
      { error: "Data masih dipakai di penugasan atau jadwal, jadi belum bisa dihapus" },
      { status: 409 },
    );
  if (kode === "P2025") return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
  console.error(e);
  return NextResponse.json({ error: "Terjadi kesalahan di server. Coba lagi." }, { status: 500 });
}

export function idDari(teks: string): number {
  const id = Number(teks);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(404, "Data tidak ditemukan");
  return id;
}
