# Rencana pengerjaan

## Teknologi

Mengikuti next-starter-kit: Next.js 16, React 19, TypeScript, Tailwind v4, shadcn/ui, Prisma 7, PostgreSQL, NextAuth v5, TanStack Query, React Hook Form, Zod. Tambahan: `exceljs` (Excel berformat) dan `jspdf` dengan `jspdf-autotable` (PDF).

Yang tidak dibawa: `src/scm.ts`, `instrumentation.ts`, dan pemanggilannya di `/api/permissions/me`. Aplikasi berjalan tanpa PROJECT_ID dan tidak mengirim data ke server monitoring.

## Mesin penjadwalan

Kode ada di `src/lib/engine`, TypeScript murni tanpa akses database, sehingga dipakai bersama oleh server, tampilan, dan tes.

1. JP penugasan dipecah menjadi blok sesuai durasi ideal.
2. Iterative forward search menempatkan blok. Blok yang menghalangi dilepas dan dicarikan tempat lain. Blok yang sering terlepas makin sulit digeser.
3. Bila buntu, blok 4 JP dipecah lebih dulu. Pecahan 1 JP dipakai terakhir.
4. Blok yang terpecah dicoba disatukan lagi, lalu susunan dirapikan sampai waktu habis.
5. Rekomendasi pindah memakai mesin yang sama dengan bobot biaya perpindahan yang berbeda.

## Desain

Dibaca sebagai: aplikasi kerja untuk staf kurikulum sekolah, bergaya papan jadwal, dial ENERGY 1 / RHYTHM 1 / MOTION 1. Belum ada panduan merek dari sekolah, jadi tampilan ini draf arah desain.

| Keputusan | Alasan |
|---|---|
| Hijau papan tulis sebagai warna utama | Dikenal di lingkungan sekolah dan kontras dengan latar putih |
| Kuning kapur untuk hal yang perlu perhatian | Satu aksen, dipakai pada bentrok dan pilihan aktif |
| Warna blok mengikuti prioritas mapel | Blok prioritas langsung terlihat |
| Plus Jakarta Sans | Huruf buatan Indonesia, angka mudah dibaca di tabel padat |
| Klik lalu pilih tujuan, selain seret | Bisa dipakai lewat keyboard dan layar sentuh |
