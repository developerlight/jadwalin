import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

/**
 * GET /api/users/[id]
 * Get a single user by ID
 */
export async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Silakan login lebih dulu" }, { status: 401 });
    }

    // Check permission
    await requirePermission(session.user.id, "user");

    const user = await db()
      .orm.public.User.where({ id })
      .where({ deletedAt: null }) // Only fetch non-deleted users
      .include("role", (r) =>
        r.select("id", "name", "description", "byPassAllFeatures", "isActive"),
      )
      .first();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ data: user });
  } catch (error: any) {
    console.error("Error fetching user:", error);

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
