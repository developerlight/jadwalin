import { NextRequest, NextResponse } from "next/server";
import { or } from "@prisma/orm-postgres/orm-client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { hash } from "bcryptjs";
import { z } from "zod";

// Validation schema for user creation
const createUserSchema = z.object({
  username: z
    .string()
    .min(3, "Username minimal 3 karakter")
    .max(50, "Username maksimal 50 karakter")
    .regex(/^[a-z0-9_-]+$/, "Username hanya boleh huruf kecil, angka, - dan _")
    .transform((val) => val.toLowerCase()),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  name: z.string().min(1, "Nama harus diisi"),
  roleId: z.number().int().positive("Pilih peran"),
  status: z.boolean().default(true),
});

/**
 * POST /api/users
 * Create a new user or restore a soft-deleted user
 */
export async function handlePOST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Silakan login lebih dulu" }, { status: 401 });
    }

    // Check permission
    await requirePermission(session.user.id, "user.create");

    // Check if this is a restore request
    const { searchParams } = new URL(request.url);
    const isRestore = searchParams.get("restore") === "true";

    // Parse and validate request body
    const body = await request.json();
    const validation = createUserSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: validation.error.issues[0]?.message ?? "Data tidak valid",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { username, email, password, name, roleId, status } = validation.data;
    const d = db();

    // 1. Check if username/email already exists in ACTIVE users
    const activeUser = await d.orm.public.User
      .where({ deletedAt: null })
      .where((u) => or(u.username.eq(username), u.email.eq(email)))
      .first();

    if (activeUser) {
      const field = activeUser.username === username ? "Username" : "Email";
      return NextResponse.json(
        { error: `${field} sudah digunakan` },
        { status: 409 }
      );
    }

    // 2. Check if username/email exists in DELETED users
    const deletedUser = await d.orm.public.User
      .select("id", "username", "email", "name", "deletedAt")
      .where((u) => u.deletedAt.isNotNull())
      .where((u) => or(u.username.eq(username), u.email.eq(email)))
      .first();

    // 3. If deleted user found and NOT a restore request, return canRestore response
    if (deletedUser && !isRestore) {
      return NextResponse.json(
        {
          error: "User dengan username/email ini pernah dihapus. Apakah ingin merestore?",
          canRestore: true,
          deletedUser,
        },
        { status: 409 }
      );
    }

    // Validate role exists and is active
    const role = await d.orm.public.Role.first({ id: roleId });

    if (!role) {
      return NextResponse.json({ error: "Peran tidak ditemukan" }, { status: 404 });
    }

    if (!role.isActive) {
      return NextResponse.json(
        { error: "Peran ini tidak aktif" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await hash(password, 10);

    // Select fields for user response
    const denganRole = (c: typeof d.orm.public.User) =>
      c.include("role", (r) =>
        r.select("id", "name", "description", "byPassAllFeatures", "isActive"),
      );

    // 4. If restore request and deleted user found, restore the user
    if (deletedUser && isRestore) {
      const restoredUser = await denganRole(d.orm.public.User)
        .where({ id: deletedUser.id })
        .updateFirst({
          username,
          email,
          password: hashedPassword,
          name,
          roleId,
          status,
          deletedAt: null, // Clear soft delete
        });

      return NextResponse.json(
        { data: restoredUser, message: "User restored successfully", restored: true },
        { status: 200 }
      );
    }

    // 5. Create new user
    const user = await denganRole(d.orm.public.User).create({
      username,
      email,
      password: hashedPassword,
      name,
      roleId,
      status,
    });

    return NextResponse.json(
      { data: user, message: "User created successfully" },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating user:", error);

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
