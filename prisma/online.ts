import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parse } from "dotenv";

/**
 * Menyiapkan database online (Prisma Postgres): membuat tabel, akun awal, lalu data contoh SMK.
 * Alamatnya dibaca dari .env.online, bukan .env, supaya database lokal tidak ikut berubah.
 */
const BERKAS = ".env.online";

function berhenti(pesan: string): never {
  console.error(pesan);
  process.exit(1);
}

if (!existsSync(BERKAS))
  berhenti(`File ${BERKAS} belum ada. Buat di folder proyek, isi satu baris: DATABASE_URL="alamat dari Prisma Console"`);
const url = parse(readFileSync(BERKAS)).DATABASE_URL;
if (!url || !URL.canParse(url)) berhenti(`DATABASE_URL di ${BERKAS} kosong atau tidak valid.`);
const { hostname, protocol } = new URL(url);
if (!/^postgres(ql)?:$/.test(protocol)) berhenti("Pakai alamat yang diawali postgres:// atau postgresql://.");
if (["localhost", "127.0.0.1", "[::1]"].includes(hostname))
  berhenti(`${BERKAS} mengarah ke database lokal. Isi dengan alamat dari Prisma Console.`);

console.log(`Database tujuan: ${hostname}`);
// Variabel yang sudah terisi tidak ditimpa isi .env oleh dotenv.
const env = { ...process.env, DATABASE_URL: url };
for (const [perintah, label] of [
  ["db:migrate", "Membuat tabel"],
  ["db:seed", "Mengisi peran, akun awal, dan jam sekolah"],
  ["db:demo", "Mengisi data contoh SMK"],
]) {
  console.log(`\n== ${label}`);
  const { status } = spawnSync(`npm run -s ${perintah}`, { stdio: "inherit", shell: true, env });
  if (status !== 0) berhenti(`\nBerhenti di langkah "${label}". Langkah berikutnya tidak dijalankan.`);
}
console.log("\nSelesai. Segera ganti password superadmin.");
