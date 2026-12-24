# Jadwalin

Aplikasi web untuk menyusun jadwal mengajar sekolah secara otomatis. Kurikulum mengisi data guru, kelas, mapel, dan jam sekolah, lalu Jadwalin menyusun jadwalnya tanpa bentrok. Hasilnya masih bisa dipindah, kemudian diunduh sebagai PDF atau Excel.

- [Fitur](#fitur)
- [Cara menggunakan](#cara-menggunakan)
- [Menjalankan di komputer sendiri](#menjalankan-di-komputer-sendiri)
- [Memasang di Prisma Console](#memasang-di-prisma-console)
- [Bila ada masalah](#bila-ada-masalah)
- [Untuk pengembang](#untuk-pengembang)

## Fitur

### Penyusunan jadwal

- Jadwal disusun otomatis. Guru, kelas, dan lab tidak pernah dipakai dua kali pada jam yang sama.
- Mapel prioritas ditempatkan dalam blok panjang, misalnya 4 JP per pertemuan. Bila tidak muat, blok dipecah menjadi 2+2. Pecahan 1 JP menjadi pilihan terakhir.
- Lama pencarian bisa dipilih: Cepat (8 detik), Biasa (20 detik), atau Teliti (60 detik).
- Data diperiksa sebelum jadwal disusun, lengkap dengan bagian yang perlu diperbaiki.
- JP yang tidak mendapat tempat ditampilkan bersama penyebab dan sarannya.

### Perubahan jadwal

- Pindahkan mapel dengan klik atau seret.
- Bila jam tujuan sudah terisi, muncul paling banyak tiga rekomendasi:
  1. Perubahan paling sedikit.
  2. Lebih banyak jadwal yang pindah supaya susunannya lebih rapi.
  3. Penataan ulang yang lebih luas untuk mendekati susunan ideal.
- Jadwal bisa dikunci, dipecah, dilepas, dan disusun ulang. Perubahan terakhir bisa diurungkan.
- Jadwal bisa dilihat untuk satu sekolah, per kelas, per guru, atau per lab.

### Data sekolah

- Jam sekolah diatur per hari: JP, istirahat, dan kegiatan seperti upacara. Jumat atau Sabtu boleh berbeda.
- Tiap guru punya target dan batas maksimal JP per minggu, serta batas harian bila diperlukan.
- Tiap mapel punya prioritas, durasi per pertemuan, dan kebutuhan lab.
- Lab bisa dibatasi untuk jurusan atau kelas tertentu.
- Waktu yang tidak tersedia bisa ditandai untuk guru, kelas, dan lab.

### Dokumen

PDF dan Excel tersedia dalam empat bentuk. Nama sekolah dan pejabat yang mengesahkan diambil dari menu **Pengaturan**.

| Dokumen | Kegunaan | Kertas |
| --- | --- | --- |
| Satu sekolah | Semua kelas dalam satu tabel | A3 |
| Per kelas | Pegangan wali kelas dan ketua kelas | A4 |
| Per guru | Pegangan tiap guru | A4 |
| Per lab | Ditempel di lab | A4 |

### Peran pengguna

| Peran | Akses |
| --- | --- |
| SUPERADMIN | Semua menu, termasuk akun pengguna |
| Kurikulum | Data sekolah, penugasan, dan jadwal |
| Guru | Melihat dan mengunduh jadwal final |

### Belum tersedia

Impor data dari Excel, notifikasi WhatsApp, akun guru yang terhubung ke data guru, dan jadwal guru pengganti.

## Cara menggunakan

### 1. Masuk dan ganti password

Akun awal adalah `superadmin` dengan password `123456`. **Ganti password ini di menu Pengguna sebelum aplikasi dipakai**, apalagi bila sudah online. Di menu yang sama, buat akun untuk kurikulum dan guru.

### 2. Isi data sekolah

Kerjakan berurutan, karena data berikutnya memakai data sebelumnya.

| Urutan | Menu | Yang diisi |
| --- | --- | --- |
| 1 | Pengaturan | Nama sekolah, tahun ajaran, semester, dan pejabat yang mengesahkan |
| 2 | Jam Sekolah | Hari aktif, jam mulai, JP, istirahat, dan upacara |
| 3 | Jurusan | Kode dan nama jurusan |
| 4 | Guru | Nama, target JP, batas maksimal JP, dan waktu yang tidak tersedia |
| 5 | Kelas | Nama, tingkat, jurusan, dan wali kelas |
| 6 | Laboratorium | Nama lab serta jurusan atau kelas yang boleh memakainya |
| 7 | Mata Pelajaran | Prioritas, durasi per pertemuan, dan lab yang dibutuhkan |

### 3. Isi penugasan guru

Buka **Penugasan Guru**, lalu tentukan guru, kelas, mapel, dan jumlah JP seminggu. Satu mapel di satu kelas boleh dibagi ke beberapa guru. Penugasan juga bisa disalin dari kelas lain.

Total JP tiap guru harus **tepat sama dengan targetnya** sebelum jadwal difinalkan. Guru yang tidak mengajar diberi target 0.

### 4. Buat jadwal

1. Buka **Jadwal**, lalu pilih **Buat jadwal**.
2. Perbaiki masalah data bila ada.
3. Pilih lama pencarian, lalu susun jadwalnya. Biarkan halaman terbuka sampai selesai.

### 5. Tinjau dan pindahkan

1. Klik mapel lalu klik jam tujuan, atau seret langsung ke sana.
2. Bila muncul rekomendasi, baca daftar perubahannya dan pilih salah satu.
3. Kunci jadwal yang tidak boleh ikut berpindah.
4. Tekan **Urungkan** bila keliru.

### 6. Finalkan dan bagikan

1. Tekan **Finalkan jadwal**. Tombol ini menolak selama masih ada bentrok, JP yang belum terjadwal, atau JP guru yang belum sesuai target.
2. Setelah final, guru bisa melihat jadwalnya. Jadwal final sebelumnya menjadi arsip.
3. Unduh PDF atau Excel.

Untuk mengubah jadwal yang sudah final, kembalikan dulu ke draf. Selama menjadi draf, guru tidak bisa melihatnya.

## Menjalankan di komputer sendiri

Butuh PostgreSQL dan Node.js 22.18 ke atas (untuk versi 24, minimal 24.11).

1. Buat database kosong di PostgreSQL, misalnya bernama `jadwalin`.
2. Pasang paket dan salin contoh pengaturan:

   ```bash
   npm install
   cp .env.example .env
   ```

3. Di `.env`, isi `DATABASE_URL` dan `AUTH_SECRET`. Biarkan dua baris `COMPOSER_` apa adanya.
4. Siapkan database, lalu jalankan aplikasinya:

   ```bash
   npm run db:migrate   # membuat tabel
   npm run db:seed      # peran, akun awal, dan jam sekolah
   npm run db:demo      # opsional: data contoh SMK
   npm run dev
   ```

5. Buka http://localhost:3000.

Data contoh berisi 6 jurusan, 26 kelas, 45 guru, dan 297 penugasan. Perintah `db:demo` berhenti bila data sekolah sudah ada.

> **Hati-hati:** `npm run db:demo -- --ganti` menghapus permanen semua data sekolah dan jadwal, lalu mengisi data contoh. Akun dan pengaturan sekolah tetap.

## Memasang di Prisma Console

Aplikasi dan databasenya dipasang lewat [Prisma Console](https://console.prisma.io).

1. Bila repositori GitHub sudah terhubung ke project, setiap push menjalankan deploy. Tanpa itu, jalankan `npx prisma deploy`.
2. Isi database online dengan salah satu cara di bawah.
3. Masuk ke aplikasi dan segera ganti password `superadmin`.

**Cara A, dari terminal.** Simpan alamat database di file `.env.online`:

```
DATABASE_URL="alamat dari Prisma Console"
```

Lalu jalankan `npm run db:online`. Perintah ini membuat tabel, akun awal, dan data contoh tanpa menyentuh database lokal. File `.env.online` tidak ikut git.

**Cara B, dari editor SQL di Studio.** Tempel seluruh isi file sekaligus, lalu jalankan:

1. `prisma/sql/1-tabel.sql`, hanya bila tabelnya belum ada.
2. `prisma/sql/2-data.sql`, untuk akun awal dan data contoh.

Bila database sudah berisi data, file kedua berhenti tanpa mengubah apa pun.

## Bila ada masalah

| Gejala | Yang perlu dilakukan |
| --- | --- |
| Error `COMPOSER_INPUT is unset` | Salin dua baris `COMPOSER_` dari `.env.example` ke `.env`, lalu jalankan ulang aplikasinya |
| Error `CONTRACT.SIGNATURE_MISSING` | Tabel belum dibuat lewat Prisma 8. Pada database kosong, jalankan `npm run db:migrate` |
| Seeder tidak berjalan | Pakai `npm run db:seed`. Perintah `npx prisma db:seed` tidak ada |
| Jadwal tidak bisa difinalkan | Lihat keterangan di halaman jadwal. Biasanya JP guru belum sama dengan target atau masih ada JP yang belum terjadwal |
| Guru tidak melihat jadwal | Jadwalnya masih draf. Finalkan dulu |

## Untuk pengembang

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 8, PostgreSQL, dan NextAuth 5.

| Lokasi | Isi |
| --- | --- |
| `src/app/(dashboard)` | Halaman |
| `src/app/api` | Endpoint |
| `src/lib/engine` | Mesin penjadwalan, tidak bergantung pada database atau React |
| `src/lib/ekspor` | Pembuat PDF dan Excel |
| `prisma` | Skema, seeder, dan SQL siap tempel |
| `migrations` | Riwayat migrasi database |
| `tests` | Tes mesin dan ekspor |

Pemeriksaan sebelum mengirim perubahan:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Dokumen lain: [aturan bisnis](docs/BRD.md), [rancangan teknis](docs/RENCANA.md), dan [rancangan tampilan](docs/RENCANA-UI.md).
