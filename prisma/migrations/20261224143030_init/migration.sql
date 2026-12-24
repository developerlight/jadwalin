-- CreateEnum
CREATE TYPE "Prioritas" AS ENUM ('TINGGI', 'SEDANG', 'RENDAH');

-- CreateEnum
CREATE TYPE "TipeSumber" AS ENUM ('GURU', 'KELAS', 'LAB');

-- CreateEnum
CREATE TYPE "StatusJadwal" AS ENUM ('DRAFT', 'FINAL', 'ARSIP');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "password" TEXT NOT NULL,
    "roleId" INTEGER NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "byPassAllFeatures" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "href" TEXT,
    "description" TEXT,
    "icon" TEXT,
    "module" TEXT,
    "isSection" BOOLEAN NOT NULL DEFAULT false,
    "sequence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "parentId" INTEGER,
    "showOnSidebar" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "id" SERIAL NOT NULL,
    "roleId" INTEGER NOT NULL,
    "permissionId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PengaturanSekolah" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "namaSekolah" TEXT NOT NULL DEFAULT '',
    "alamat" TEXT NOT NULL DEFAULT '',
    "kota" TEXT NOT NULL DEFAULT '',
    "tahunAjaran" TEXT NOT NULL DEFAULT '',
    "semester" TEXT NOT NULL DEFAULT 'Ganjil',
    "ttd1Jabatan" TEXT NOT NULL DEFAULT 'Kepala Sekolah',
    "ttd1Nama" TEXT NOT NULL DEFAULT '',
    "ttd1Nip" TEXT NOT NULL DEFAULT '',
    "ttd2Jabatan" TEXT NOT NULL DEFAULT 'Waka Kurikulum',
    "ttd2Nama" TEXT NOT NULL DEFAULT '',
    "ttd2Nip" TEXT NOT NULL DEFAULT '',
    "bolehLewatIstirahat" BOOLEAN NOT NULL DEFAULT true,
    "mapelBedaHari" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PengaturanSekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HariSekolah" (
    "hari" INTEGER NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT false,
    "jamMulai" TEXT NOT NULL DEFAULT '07:00',
    "slots" JSONB NOT NULL,

    CONSTRAINT "HariSekolah_pkey" PRIMARY KEY ("hari")
);

-- CreateTable
CREATE TABLE "Jurusan" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Jurusan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Guru" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "nip" TEXT NOT NULL DEFAULT '',
    "targetJp" INTEGER NOT NULL,
    "maxJp" INTEGER NOT NULL,
    "maxJpHari" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Guru_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kelas" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "tingkat" TEXT NOT NULL,
    "jurusanId" INTEGER NOT NULL,
    "waliKelasId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kelas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lab" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mapel" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "prioritas" "Prioritas" NOT NULL DEFAULT 'SEDANG',
    "durasiIdeal" INTEGER NOT NULL DEFAULT 2,
    "bolehDipecah" BOOLEAN NOT NULL DEFAULT true,
    "butuhLab" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mapel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penugasan" (
    "id" SERIAL NOT NULL,
    "guruId" INTEGER NOT NULL,
    "kelasId" INTEGER NOT NULL,
    "mapelId" INTEGER NOT NULL,
    "jp" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Penugasan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Larangan" (
    "id" SERIAL NOT NULL,
    "tipe" "TipeSumber" NOT NULL,
    "refId" INTEGER NOT NULL,
    "hari" INTEGER NOT NULL,
    "jpKe" INTEGER NOT NULL,

    CONSTRAINT "Larangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Jadwal" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "status" "StatusJadwal" NOT NULL DEFAULT 'DRAFT',
    "tahunAjaran" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "versi" INTEGER NOT NULL DEFAULT 1,
    "waktu" JSONB,
    "finalAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Jadwal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JadwalBlok" (
    "id" SERIAL NOT NULL,
    "jadwalId" INTEGER NOT NULL,
    "penugasanId" INTEGER,
    "guruId" INTEGER NOT NULL,
    "kelasId" INTEGER NOT NULL,
    "mapelId" INTEGER NOT NULL,
    "labId" INTEGER,
    "durasi" INTEGER NOT NULL,
    "hari" INTEGER,
    "mulai" INTEGER,
    "terkunci" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "JadwalBlok_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiwayatJadwal" (
    "id" SERIAL NOT NULL,
    "jadwalId" INTEGER NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "oleh" TEXT NOT NULL,
    "sebelum" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RiwayatJadwal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_JurusanToLab" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_JurusanToLab_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_KelasToLab" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_KelasToLab_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_LabToMapel" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_LabToMapel_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_username_idx" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_status_deletedAt_idx" ON "User"("status", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_label_key" ON "Permission"("label");

-- CreateIndex
CREATE INDEX "Permission_parentId_idx" ON "Permission"("parentId");

-- CreateIndex
CREATE INDEX "Permission_sequence_idx" ON "Permission"("sequence");

-- CreateIndex
CREATE INDEX "Permission_module_idx" ON "Permission"("module");

-- CreateIndex
CREATE INDEX "RolePermission_roleId_idx" ON "RolePermission"("roleId");

-- CreateIndex
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_roleId_permissionId_key" ON "RolePermission"("roleId", "permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "Jurusan_kode_key" ON "Jurusan"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Guru_kode_key" ON "Guru"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Kelas_nama_key" ON "Kelas"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Lab_kode_key" ON "Lab"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Mapel_kode_key" ON "Mapel"("kode");

-- CreateIndex
CREATE INDEX "Penugasan_guruId_idx" ON "Penugasan"("guruId");

-- CreateIndex
CREATE UNIQUE INDEX "Penugasan_kelasId_mapelId_guruId_key" ON "Penugasan"("kelasId", "mapelId", "guruId");

-- CreateIndex
CREATE UNIQUE INDEX "Larangan_tipe_refId_hari_jpKe_key" ON "Larangan"("tipe", "refId", "hari", "jpKe");

-- CreateIndex
CREATE INDEX "JadwalBlok_jadwalId_idx" ON "JadwalBlok"("jadwalId");

-- CreateIndex
CREATE INDEX "RiwayatJadwal_jadwalId_idx" ON "RiwayatJadwal"("jadwalId");

-- CreateIndex
CREATE INDEX "_JurusanToLab_B_index" ON "_JurusanToLab"("B");

-- CreateIndex
CREATE INDEX "_KelasToLab_B_index" ON "_KelasToLab"("B");

-- CreateIndex
CREATE INDEX "_LabToMapel_B_index" ON "_LabToMapel"("B");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permission" ADD CONSTRAINT "Permission_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Permission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kelas" ADD CONSTRAINT "Kelas_jurusanId_fkey" FOREIGN KEY ("jurusanId") REFERENCES "Jurusan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kelas" ADD CONSTRAINT "Kelas_waliKelasId_fkey" FOREIGN KEY ("waliKelasId") REFERENCES "Guru"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_guruId_fkey" FOREIGN KEY ("guruId") REFERENCES "Guru"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_kelasId_fkey" FOREIGN KEY ("kelasId") REFERENCES "Kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_mapelId_fkey" FOREIGN KEY ("mapelId") REFERENCES "Mapel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalBlok" ADD CONSTRAINT "JadwalBlok_jadwalId_fkey" FOREIGN KEY ("jadwalId") REFERENCES "Jadwal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalBlok" ADD CONSTRAINT "JadwalBlok_penugasanId_fkey" FOREIGN KEY ("penugasanId") REFERENCES "Penugasan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalBlok" ADD CONSTRAINT "JadwalBlok_guruId_fkey" FOREIGN KEY ("guruId") REFERENCES "Guru"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalBlok" ADD CONSTRAINT "JadwalBlok_kelasId_fkey" FOREIGN KEY ("kelasId") REFERENCES "Kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalBlok" ADD CONSTRAINT "JadwalBlok_mapelId_fkey" FOREIGN KEY ("mapelId") REFERENCES "Mapel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalBlok" ADD CONSTRAINT "JadwalBlok_labId_fkey" FOREIGN KEY ("labId") REFERENCES "Lab"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiwayatJadwal" ADD CONSTRAINT "RiwayatJadwal_jadwalId_fkey" FOREIGN KEY ("jadwalId") REFERENCES "Jadwal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_JurusanToLab" ADD CONSTRAINT "_JurusanToLab_A_fkey" FOREIGN KEY ("A") REFERENCES "Jurusan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_JurusanToLab" ADD CONSTRAINT "_JurusanToLab_B_fkey" FOREIGN KEY ("B") REFERENCES "Lab"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_KelasToLab" ADD CONSTRAINT "_KelasToLab_A_fkey" FOREIGN KEY ("A") REFERENCES "Kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_KelasToLab" ADD CONSTRAINT "_KelasToLab_B_fkey" FOREIGN KEY ("B") REFERENCES "Lab"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LabToMapel" ADD CONSTRAINT "_LabToMapel_A_fkey" FOREIGN KEY ("A") REFERENCES "Lab"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LabToMapel" ADD CONSTRAINT "_LabToMapel_B_fkey" FOREIGN KEY ("B") REFERENCES "Mapel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
