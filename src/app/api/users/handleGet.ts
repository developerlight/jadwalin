import { NextRequest, NextResponse } from "next/server";
import { or, orderByField } from "@prisma/orm-postgres/orm-client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

/**
 * GET /api/users
 * List users with pagination, search, and role filtering
 */
export async function handleGET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Silakan login lebih dulu" }, { status: 401 });
    }

    // Check permission
    await requirePermission(session.user.id, "user");

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    const roleId = searchParams.get("roleId");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Whitelist allowed sort fields for security
    const allowedSortFields = [
      "username",
      "name",
      "email",
      "createdAt",
      "updatedAt",
    ];
    const validSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const validSortOrder =
      sortOrder === "asc" || sortOrder === "desc" ? sortOrder : "desc";

    const d = db();

    // Filter: hanya pengguna yang belum dihapus, dengan pencarian dan peran opsional.
    const tersaring = (c: typeof d.orm.public.User) => {
      let r = c.where({ deletedAt: null });
      if (search)
        r = r.where((u) =>
          or(u.name.ilike(`%${search}%`), u.email.ilike(`%${search}%`), u.username.ilike(`%${search}%`))
        );
      if (roleId) r = r.where({ roleId: parseInt(roleId) });
      return r;
    };

    // Get total count
    const { n: total } = await tersaring(d.orm.public.User).aggregate((a) => ({ n: a.count() }));

    // Get paginated users
    const users = await tersaring(d.orm.public.User)
      .orderBy(orderByField(d.orm.public.User, validSortBy, validSortOrder, allowedSortFields as never))
      .include("role", (r) =>
        r.select("id", "name", "description", "byPassAllFeatures", "isActive"),
      )
      .offset((page - 1) * limit)
      .limit(limit)
      .all();

    return NextResponse.json({
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Error fetching users:", error);

    if (error.message?.startsWith("Permission denied")) {
      return NextResponse.json(
        { error: "Anda tidak punya izin untuk tindakan ini", details: error.message },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: "Terjadi kesalahan di server. Coba lagi." },
      { status: 500 }
    );
  }
}
