import { db } from "./db";
import { seedRolesAndPermissions } from "./seeder/rolePermissions.seed";
import { seedUsers } from "./seeder/users.seed";
import { HARI_BAWAAN } from "../src/lib/contoh";

async function main() {
  console.log("Starting database seed...");

  // Step 1: Seed roles and permissions
  const { superAdminRoleId } = await seedRolesAndPermissions(db);

  // Step 2: Seed users (depends on roles)
  await seedUsers(db, superAdminRoleId!);

  // Step 3: Jam sekolah bawaan dan pengaturan. Data yang sudah diubah tidak ditimpa.
  for (const { hari, slots, ...h } of HARI_BAWAAN) {
    await db.orm.public.HariSekolah.upsert({
      create: { hari, ...h, slots: slots as unknown as never },
      update: {},
    });
  }
  await db.orm.public.PengaturanSekolah.upsert({ create: { id: 1 }, update: {} });

  console.log("\n✓ Database seed completed successfully!");
  console.log("\n========================================");
  console.log("Super Admin Credentials:");
  console.log("Username: superadmin");
  console.log("Password awal: 123456 (segera ganti)");
  console.log("\n----------------------------------------");
}

main()
  .catch((e) => {
    console.error("Error during seed:", e);
    process.exitCode = 1;
  })
  .finally(() => db.close());
