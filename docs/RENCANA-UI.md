# Rencana penyesuaian tampilan

Tanggal 25 Desember 2026. Acuan bersama untuk semua yang mengubah tampilan.

## Tujuan

Tampilan tetap mudah dipakai staf kurikulum dan guru saat datanya sebesar sekolah sungguhan: 26 kelas, 45 guru, 46 mapel, 8 ruang, dan 6 hari.

## Arah desain (draf, belum disahkan pemilik produk)

ENERGY 1, RHYTHM 1, MOTION 1. Alat kerja yang tenang. Ciri khasnya hijau papan tulis dan kuning kapur.

- **Hijau pekat (`bg-primary`) hanya untuk tindakan utama di layar.** Menu aktif, tab, dan pilihan terpilih memakai `bg-accent` dengan teks tebal berwarna `text-primary`.
- **Kepala tabel dan kepala hari netral.** Hari ini diberi tanda teks "Hari ini".
- **Kuning kapur hanya untuk istirahat, kegiatan, dan hal yang perlu perhatian.**
- Kartu memakai garis tepi, tanpa bayangan. Bayangan hanya untuk dialog dan menu yang mengambang.
- Tidak ada garis warna di sisi kiri kartu, gradasi, kaca buram, atau animasi hiasan.
- Radius, jarak, dan ukuran huruf mengikuti token yang ada. Jangan menambah pustaka.

## Pembagian berkas

Setiap bagian hanya mengubah berkas miliknya.

| Bagian | Berkas |
|---|---|
| A. Fondasi | `src/app/globals.css`, `src/app/(dashboard)/layout.tsx`, `src/components/layout`, `src/components/ui`, `src/components/scm-ui`, `src/components/app/{Halaman,Status,Prioritas,Pilih,Konfirmasi}.tsx` |
| B. API | `src/lib/master.ts`, `src/app/api/master` |
| C. Jadwal | `src/app/(dashboard)/jadwal` |
| D. Data dan penugasan | `src/app/(dashboard)/{dashboard,penugasan,guru,kelas,jurusan,mapel,lab}`, `src/components/app/{HalamanMaster,Kesiapan}.tsx` |
| E. Setelan dan masuk | `src/app/(dashboard)/{jam-sekolah,pengaturan,users}`, `src/app/login`, `src/components/app/KetersediaanDialog.tsx` |

## Rincian

### A. Fondasi

- Menu aktif memakai `bg-accent text-primary font-semibold`. Sidebar tetap bisa diciutkan.
- Header menampilkan nama halaman yang sedang dibuka di ponsel, bukan hanya nama aplikasi.
- `Memuat` memakai kerangka abu-abu (Skeleton) dengan teks status untuk pembaca layar.
- `Pilih` mendukung `grup?: string` pada `Opsi`. Opsi dengan grup yang sama tampil di bawah judul grupnya, sesuai urutan kemunculan.
- `DataTable`:
  - Pilihan baris 25, 50, 100. Bawaan 25.
  - Properti baru `saringan?: { kunci: string; label: string; opsi: { value: string; label: string }[] }[]`. Tampil sebagai pilihan di samping pencarian dengan opsi awal "Semua ...". Nilainya diteruskan ke `fetchAction` sebagai `saring: Record<string, string>`, ikut `queryKey`, dan mengembalikan ke halaman 1.
  - Tombol "Hapus saringan" muncul bila ada saringan atau pencarian.
  - Keadaan gagal punya tombol "Coba lagi".
  - Kepala tabel yang bisa diurutkan memakai `aria-sort`.

### B. API

`GET /api/master/[jenis]` menerima saringan tambahan. Nilai kosong diabaikan, nilai tidak sah ditolak 400.

| Jenis | Parameter |
|---|---|
| kelas | `jurusanId`, `tingkat` |
| mapel | `prioritas`, `butuhLab` (`1` atau `0`) |
| guru | `sesuai` (`1` JP sama dengan target, `0` belum sama) |
| lab | `jurusanId` (termasuk lab yang terbuka untuk semua) |

### C. Jadwal

- **Ponsel (di bawah `md`)**: jadwal mingguan tampil satu hari per layar dengan pilihan hari di atasnya. Memindahkan mapel tetap bisa: pilih mapel, ganti hari, pilih tujuan. Mulai `md` tampil semua hari.
- **Pilihan kelas** dikelompokkan per tingkat dengan `grup`. Guru dan lab tidak perlu grup.
- **Satu sekolah**: saringan tingkat dan jurusan, serta pilihan hari. Kolom JP dan kepala kelas tetap terlihat saat digeser.
- Kepala hari netral dengan tanda "Hari ini".
- Ringkasan di atas: JP terjadwal, blok prioritas utuh, bentrok, dan JP belum terjadwal. Angka nol yang baik tidak perlu ditonjolkan.
- Tindakan di atas tetap ringkas di ponsel.
- Semua fungsi yang ada dipertahankan: seret, klik, kunci, pecah, lepas, urungkan, rekomendasi 1 sampai 3, sesuaikan, unduh, finalkan, kembalikan ke draf, dan susun ulang.
- Daftar jadwal: jadwal final di atas dan terpisah dari draf serta arsip.

### D. Data dan penugasan

- **Beranda kurikulum**, urut dari atas:
  1. Status jadwal: yang berlaku, atau langkah berikutnya bila belum ada.
  2. Pemeriksaan data. Bila semua beres cukup satu baris.
  3. Beban: guru yang JP-nya belum sesuai target. Pemakaian ruang tidak ditampilkan karena butuh jadwal.
  4. Tujuh langkah. Bila semua selesai, diringkas dalam bagian yang bisa dibuka.
- **Penugasan**: daftar kiri punya pencarian dan saringan "Belum sesuai saja". Kelas dikelompokkan per tingkat. Mapel yang sudah dipakai jurusan itu tampil di grup atas, sisanya di "Mapel lain". Setelah menambah, fokus kembali ke isian mapel.
- **Data master** memakai `saringan` dari `DataTable`:
  - kelas: jurusan, tingkat
  - mapel: prioritas, kebutuhan lab
  - guru: kesesuaian target
  - lab: jurusan
- Nama yang diedit tidak pernah terpotong tanpa cara membacanya.

### E. Setelan dan masuk

- **Jam sekolah**: ringkasan seminggu di atas. Tiap hari menampilkan jam mulai, jam istirahat, jam selesai, dan jumlah JP. Kartu itu sekaligus pemilih hari. Navigasi keyboardnya sesuai peran yang dipakai.
- **Pengaturan**: dikelompokkan menjadi identitas sekolah, penanda tangan, dan aturan penyusunan. Tombol simpan selalu terlihat dan status perubahan dijelaskan.
- **Pengguna**: teks, dialog, dan tombol seragam dengan halaman lain.
- **Masuk**: selaras dengan arah desain di atas.

## Syarat untuk semua bagian

- Fungsi, izin, dan aturan bisnis yang ada tidak berubah.
- Berfungsi di lebar 320, 768, dan 1280 px, tema terang dan gelap, serta dengan keyboard.
- Kontras teks 4,5:1, garis kontrol 3:1.
- Bahasa Indonesia yang jelas, tanpa karakter em dash.
