import type { PostgresClient } from "@prisma/orm-postgres/runtime";
import type { Contract } from "../../src/prisma/contract";

// ========================================
// Type Definitions
// ========================================

interface RoleDefinition {
  name: string;
  description: string;
  byPassAllFeatures: boolean;
  isActive: boolean;
}

interface PermissionDefinition {
  code: string;
  label: string;
  description: string;
  module: string;
  isSection: boolean;
  sequence: number;
  showOnSidebar: boolean;
  isActive: boolean;
  href?: string | null;
  icon?: string | null;
  parentCode?: string | null;
}

interface RolePermissionMapping {
  roleName: string;
  permissionCodes: string[];
}

// ========================================
// Data Definitions
// ========================================

const roleDefinitions: RoleDefinition[] = [
  { name: "SUPERADMIN", description: "Akses penuh, termasuk akun pengguna", byPassAllFeatures: true, isActive: true },
  { name: "Kurikulum", description: "Mengelola data, penugasan, dan jadwal", byPassAllFeatures: false, isActive: true },
  { name: "Guru", description: "Melihat dan mengunduh jadwal final", byPassAllFeatures: false, isActive: true },
];

let urutan = 0;
const bagian = (code: string, label: string): PermissionDefinition => ({
  code, label, description: label, module: code, isSection: true, sequence: ++urutan, showOnSidebar: true, isActive: true,
});
const menu = (code: string, label: string, href: string, icon: string, module: string): PermissionDefinition => ({
  code, label, href, icon, module, description: `Membuka halaman ${label}`, isSection: false, sequence: ++urutan, showOnSidebar: true, isActive: true,
});
const izin = (code: string, label: string, module: string): PermissionDefinition => ({
  code, label, module, description: label, isSection: false, sequence: ++urutan, showOnSidebar: false, isActive: true,
});

const permissionDefinitions: PermissionDefinition[] = [
  menu("dashboard", "Beranda", "/dashboard", "Home", "dashboard"),
  bagian("penjadwalan", "Penjadwalan"),
  menu("jadwal", "Jadwal", "/jadwal", "CalendarDays", "penjadwalan"),
  menu("penugasan", "Penugasan Guru", "/penugasan", "ClipboardList", "penjadwalan"),
  bagian("master", "Data Sekolah"),
  menu("guru", "Guru", "/guru", "Contact", "master"),
  menu("kelas", "Kelas", "/kelas", "School", "master"),
  menu("jurusan", "Jurusan", "/jurusan", "GraduationCap", "master"),
  menu("mapel", "Mata Pelajaran", "/mapel", "BookOpen", "master"),
  menu("lab", "Laboratorium", "/lab", "Monitor", "master"),
  bagian("setelan", "Setelan"),
  menu("jam_sekolah", "Jam Sekolah", "/jam-sekolah", "Clock", "setelan"),
  menu("pengaturan", "Pengaturan", "/pengaturan", "Settings", "setelan"),
  menu("user", "Pengguna", "/users", "Users", "setelan"),
  izin("jadwal.kelola", "Membuat dan mengubah jadwal", "penjadwalan"),
  izin("data.lihat", "Melihat data sekolah", "master"),
  izin("data.kelola", "Mengubah data sekolah", "master"),
  izin("user.create", "Menambah pengguna", "setelan"),
  izin("user.edit", "Mengubah pengguna", "setelan"),
  izin("user.delete", "Menghapus pengguna", "setelan"),
];

const semuaKode = permissionDefinitions.map((p) => p.code);
const rolePermissionMappings: RolePermissionMapping[] = [
  { roleName: "SUPERADMIN", permissionCodes: semuaKode },
  { roleName: "Kurikulum", permissionCodes: semuaKode.filter((k) => !k.startsWith("user")) },
  { roleName: "Guru", permissionCodes: ["dashboard", "penjadwalan", "jadwal"] },
];

// ========================================
// Helper Functions
// ========================================

async function createOrUpdatePermission(
  db: PostgresClient<Contract>,
  permDef: PermissionDefinition,
  parentId: number | null,
) {
  return await db.orm.public.Permission.upsert({
    conflictOn: ["code"],
    update: {
      label: permDef.label,
      description: permDef.description,
      icon: permDef.icon,
      module: permDef.module,
      isSection: permDef.isSection,
      sequence: permDef.sequence,
      showOnSidebar: permDef.showOnSidebar,
      isActive: permDef.isActive,
      href: permDef.href,
      parentId: parentId,
    },
    create: {
      code: permDef.code,
      label: permDef.label,
      description: permDef.description,
      icon: permDef.icon,
      module: permDef.module,
      isSection: permDef.isSection,
      sequence: permDef.sequence,
      showOnSidebar: permDef.showOnSidebar,
      isActive: permDef.isActive,
      href: permDef.href,
      parentId: parentId,
    },
  });
}

// ========================================
// Main Seeder Function
// ========================================

export async function seedRolesAndPermissions(db: PostgresClient<Contract>) {
  // Step 1: Create Roles
  console.log("Creating roles...");
  const createdRoles = new Map<string, { id: number; name: string }>();

  for (const roleDef of roleDefinitions) {
    const role = await db.orm.public.Role.upsert({
      conflictOn: ["name"],
      update: {
        byPassAllFeatures: roleDef.byPassAllFeatures,
        isActive: roleDef.isActive,
        description: roleDef.description,
      },
      create: roleDef,
    });

    createdRoles.set(role.name, role as any);
    console.log(`✓ Created/Updated role: ${role.name} (ID: ${role.id})`);
  }

  // Step 2: Create Permissions (Two-Pass for parent-child relationships)
  console.log("\nCreating permissions...");
  const createdPermissions = new Map<string, { id: number; code: string }>();

  // Pass 1: Create parent permissions
  const parentPermissions = permissionDefinitions.filter(
    (p) => p.parentCode === null,
  );
  for (const permDef of parentPermissions) {
    const permission = await createOrUpdatePermission(db, permDef, null);
    createdPermissions.set(permission.code, permission as any);
    console.log(
      `✓ Created/Updated permission: ${permission.code} (ID: ${permission.id})`,
    );
  }

  // Pass 2: Create child permissions
  const childPermissions = permissionDefinitions.filter(
    (p) => p.parentCode !== null,
  );
  for (const permDef of childPermissions) {
    const parentPermission = createdPermissions.get(permDef.parentCode!);
    const permission = await createOrUpdatePermission(
      db,
      permDef,
      parentPermission?.id ?? null,
    );
    createdPermissions.set(permission.code, permission as any);
    console.log(
      `✓ Created/Updated permission: ${permission.code} (ID: ${permission.id})`,
    );
  }

  // Step 3: Assign Permissions to Roles (Batch)
  console.log("\nAssigning permissions to roles...");

  for (const mapping of rolePermissionMappings) {
    const role = createdRoles.get(mapping.roleName);
    if (!role) {
      console.warn(`⚠ Role ${mapping.roleName} not found, skipping...`);
      continue;
    }

    const permissionIds = mapping.permissionCodes
      .map((code) => createdPermissions.get(code)?.id)
      .filter((id) => id !== undefined);

    if (permissionIds.length === 0) {
      console.warn(`⚠ No permissions found for role ${mapping.roleName}`);
      continue;
    }

    // Batch create role-permission assignments; skipDuplicates: baris yang sudah ada tidak ditulis dua kali.
    await db.orm.public.RolePermission.createAndCount(
      permissionIds.map((permissionId) => ({
        roleId: role.id,
        permissionId: permissionId!,
        createdBy: "system",
      })),
      { onConflict: "skip" },
    );

    console.log(
      `✓ Assigned ${permissionIds.length} permissions to ${role.name}`,
    );
  }

  // Return role IDs for use in other seeders
  return {
    superAdminRoleId: createdRoles.get("SUPERADMIN")?.id,
  };
}
