import type { PostgresClient } from "@prisma/orm-postgres/runtime";
import type { Contract } from "../../src/prisma/contract";
import * as bcrypt from "bcryptjs";

export async function seedUsers(db: PostgresClient<Contract>, superAdminRoleId: number) {
  console.log("\nCreating super admin user...");

  const hashedPassword = await bcrypt.hash("123456", 10);

  const superAdminUser = await db.orm.public.User.upsert({
    // Seed boleh diulang tanpa mengembalikan kata sandi yang sudah diganti.
    conflictOn: ["email"],
    update: { roleId: superAdminRoleId },
    create: {
      username: "superadmin",
      email: "admin@example.com",
      password: hashedPassword,
      roleId: superAdminRoleId,
      name: "Super Admin",
      status: true,
      emailVerified: new Date(),
    },
  });

  console.log(
    `✓ Created/Updated super admin user: ${superAdminUser.email} (ID: ${superAdminUser.id})`
  );

  return superAdminUser;
}
