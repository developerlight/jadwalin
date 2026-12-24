# Jadwalin

Aplikasi web penyusun jadwal mengajar otomatis untuk sekolah.

- Aturan bisnis dan keputusan: [docs/BRD.md](docs/BRD.md)
- Rancangan teknis: [docs/RENCANA.md](docs/RENCANA.md)

## Menjalankan

Butuh Node.js 20.9 ke atas dan PostgreSQL.

```bash
npm install
cp .env.example .env      # isi DATABASE_URL dan AUTH_SECRET
npm run db:migrate        # membuat tabel
npm run db:seed           # peran, akun awal, dan jam sekolah bawaan
npm run db:demo           # opsional: data contoh 6 jurusan, 26 kelas, 45 guru
npm run dev
```

Untuk database online di [Prisma Console](https://console.prisma.io), simpan alamatnya di file `.env.online` dengan isi `DATABASE_URL="..."`, lalu jalankan `npm run db:online`. Perintah itu membuat tabel, akun awal, dan data contoh tanpa menyentuh database lokal. File `.env.online` tidak ikut git.

`db:demo` berhenti bila data sekolah sudah terisi. `npm run db:demo -- --ganti` menghapus permanen semua data sekolah dan jadwal, lalu mengisi data contoh. Akun dan pengaturan sekolah tetap.

Buka http://localhost:3000. Akun awal: `superadmin` / `123456`. Ganti passwordnya di menu Pengguna sebelum aplikasi dipakai.

Untuk produksi: `npm run build` lalu `npm start`.

## Urutan pakai

1. **Jam Sekolah**: JP, istirahat, dan kegiatan tiap hari.
2. **Jurusan, Kelas, Guru, Mata Pelajaran, Laboratorium**: termasuk batas JP guru, prioritas mapel, izin lab, dan waktu yang tidak tersedia.
3. **Penugasan Guru**: siapa mengajar apa, di kelas mana, berapa JP.
4. **Jadwal > Buat jadwal**: disusun otomatis.
5. Tinjau, pindahkan bila perlu (klik atau seret), finalkan, lalu unduh PDF atau Excel.

Nama pejabat yang tercantum di dokumen diatur di menu **Pengaturan**.

## Peran

| Peran | Akses |
| --- | --- |
| SUPERADMIN | Semua menu, termasuk pengguna |
| Kurikulum | Data sekolah, penugasan, dan jadwal |
| Guru | Melihat dan mengunduh jadwal final |

## Struktur

- `src/lib/engine`: mesin penjadwalan, TypeScript murni tanpa ketergantungan pada database atau React
- `src/lib/ekspor`: pembuat PDF dan Excel
- `src/app/(dashboard)`: halaman
- `src/app/api`: endpoint
- `tests`: tes mesin dan ekspor

## Pemeriksaan

```bash
npm run typecheck
npm run lint
npm test
```
