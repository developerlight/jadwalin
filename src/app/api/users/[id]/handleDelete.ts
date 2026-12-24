import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

/**
 * DELETE /api/users/[id]
 * Soft delete a user
 */
export async function handleDELETE(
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
    await requirePermission(session.user.id, "user.delete");

    // Prevent self-delete
    if (id === session.user.id) {
      return NextResponse.json(
        { error: "Anda tidak bisa menghapus akun sendiri" },
        { status: 403 }
      );
    }
    const d = db();

    // Check if user exists and get their role
    const userToDelete = await d.orm.public.User
      .select("id", "username", "email")
      .include("role", (r) => r.select("byPassAllFeatures"))
      .where({ id })
      .where({ deletedAt: null }) // Only find non-deleted users
      .first();

    if (!userToDelete) {
      return NextResponse.json(
        { error: "User tidak ditemukan" },
        { status: 404 }
      );
    }

    // Prevent deleting the last super admin
    if (userToDelete.role && (userToDelete.role as unknown as { byPassAllFeatures: boolean }).byPassAllFeatures) {
      const { n: superAdminCount } = await d.orm.public.User
        .where({ deletedAt: null }) // Count only active super admins
        .where((u: any) => u.role.byPassAllFeatures.eq(true))
        .aggregate((a) => ({ n: a.count() }));

      if (superAdminCount <= 1) {
        return NextResponse.json(
          { error: "Tidak dapat menghapus super admin terakhir" },
          { status: 403 }
        );
      }
    }

    // SOFT DELETE: Update instead of delete
    await d.orm.public.User.where({ id }).updateFirst({
      deletedAt: new Date(),
      status: false, // Also mark as inactive
    });

    return NextResponse.json(
      { message: "User berhasil dihapus" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting user:", error);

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
