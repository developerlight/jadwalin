import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const d = db();

    // Fetch user with role and permissions
    const user = await d.orm.public.User
      .select("id", "status", "deletedAt")
      .include("role", (role) =>
        role
          .select("id", "name", "byPassAllFeatures")
          .include("RolePermission", (rp) =>
            rp.include("permission", (p) =>
              p.select(
                "id",
                "code",
                "label",
                "href",
                "description",
                "icon",
                "module",
                "isSection",
                "sequence",
                "parentId",
                "showOnSidebar",
                "isActive",
                "createdAt",
                "updatedAt",
              ),
            ),
          ),
      )
      .first({ id: session.user.id });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if user is active
    if (!user.status || user.deletedAt) {
      return NextResponse.json(
        { error: "Akun tidak aktif. Hubungi administrator." },
        { status: 403 }
      );
    }

    // Extract permissions from role
    // If user has byPassAllFeatures, return all active permissions
    let permissions;
    if (user.role!.byPassAllFeatures) {
      permissions = await d.orm.public.Permission
        .select(
          "id",
          "code",
          "label",
          "href",
          "description",
          "icon",
          "module",
          "isSection",
          "sequence",
          "parentId",
          "showOnSidebar",
          "isActive",
          "createdAt",
          "updatedAt",
        )
        .where({ isActive: true })
        .orderBy((p) => p.sequence.asc())
        .all();
    } else {
      permissions = user.role!.RolePermission.map((rp) => rp.permission).filter(
        (p) => p && p.isActive,
      );
    }

    return NextResponse.json({
      permissions,
      byPassAllFeatures: user.role!.byPassAllFeatures,
      roleName: user.role!.name,
    });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
