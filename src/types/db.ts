import type { Models } from "@/prisma/contract";

/** Baris model dari kontrak Prisma ORM 8, untuk komponen yang hanya butuh tipenya. */
export type User = Models.public_User;
export type Role = Models.public_Role;
export type JadwalBlok = Models.public_JadwalBlok;
export type Jadwal = Models.public_Jadwal;
export type Guru = Models.public_Guru;
export type Kelas = Models.public_Kelas;
export type Mapel = Models.public_Mapel;
export type Lab = Models.public_Lab;
export type Jurusan = Models.public_Jurusan;
export type Penugasan = Models.public_Penugasan;
export type Permission = Models.public_Permission;
export type RolePermission = Models.public_RolePermission;
export type Larangan = Models.public_Larangan;
export type HariSekolah = Models.public_HariSekolah;
export type PengaturanSekolah = Models.public_PengaturanSekolah;
export type RiwayatJadwal = Models.public_RiwayatJadwal;
