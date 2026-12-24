import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { seedRolesAndPermissions } from "./seeder/rolePermissions.seed";
import { seedUsers } from "./seeder/users.seed";
import { HARI_BAWAAN } from "../src/lib/contoh";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting database seed...");

  // Step 1: Seed roles and permissions
  const { superAdminRoleId } = await seedRolesAndPermissions(prisma);

  // Step 2: Seed users (depends on roles)
  await seedUsers(prisma, superAdminRoleId);

  // Step 3: Jam sekolah bawaan dan pengaturan. Data yang sudah diubah tidak ditimpa.
  for (const { hari, slots, ...h } of HARI_BAWAAN) {
    await prisma.hariSekolah.upsert({ where: { hari }, update: {}, create: { hari, ...h, slots: slots as object[] } });
  }
  await prisma.pengaturanSekolah.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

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
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
