# BRD: Jadwalin, Aplikasi Jadwal Mengajar Otomatis

Versi 1.1, 25 Desember 2026

## 1. Tujuan

Bagian kurikulum memasukkan data guru, kelas, mapel, jam sekolah, dan penugasan. Aplikasi menyusun jadwal satu minggu tanpa bentrok, menjaga mapel prioritas tetap dalam blok panjang, dan membantu memindahkan jadwal dengan rekomendasi. Hasilnya dicetak ke PDF atau Excel.

Prinsip dasar: total JP adalah akumulasi kebutuhan satu minggu. Pembagian per hari mengikuti waktu yang tersedia, prioritas mapel, dan batasan tiap guru. Guru tidak dipaksa memiliki JP harian yang sama.

## 2. Pengguna

| Peran | Wewenang |
|---|---|
| Superadmin | Semua fitur, termasuk akun pengguna |
| Kurikulum | Data master, penugasan, pengaturan, membuat, mengubah, dan mengesahkan jadwal |
| Guru | Melihat dan mengunduh jadwal yang sudah final |

## 3. Alur

1. Isi pengaturan sekolah dan penanda tangan.
2. Atur hari aktif, jam mulai, durasi JP, istirahat, dan kegiatan seperti upacara.
3. Isi jurusan, kelas, guru, lab, dan mapel.
4. Isi penugasan: guru, kelas, mapel, dan jumlah JP per minggu.
5. Jalankan pengecekan kesiapan, lalu buat jadwal.
6. Tinjau hasil. Pindahkan jadwal bila perlu, pilih satu dari maksimal tiga rekomendasi.
7. Finalkan, lalu unduh PDF atau Excel.

## 4. Masukan

| Data | Isi |
|---|---|
| Jam sekolah | Hari aktif, jam mulai, urutan JP, istirahat, kegiatan. Tiap hari boleh berbeda |
| Guru | Nama, kode, NIP, target JP per minggu, batas maksimal JP per minggu, batas JP per hari (opsional), waktu tidak tersedia |
| Kelas | Nama, tingkat, jurusan, wali kelas, waktu tidak tersedia |
| Mapel | Kode, nama, prioritas, durasi ideal per pertemuan, boleh dipecah, kebutuhan lab, lab yang diizinkan |
| Lab | Nama, jurusan atau kelas yang diizinkan, waktu tidak tersedia |
| Penugasan | Guru, kelas, mapel, JP per minggu |

## 5. Aturan bisnis

### Wajib, tidak pernah dilanggar

| Kode | Aturan |
|---|---|
| W1 | Satu guru mengajar satu kelas pada satu waktu |
| W2 | Satu kelas menerima satu mapel pada satu waktu |
| W3 | Satu lab dipakai satu kelas pada satu waktu |
| W4 | Tidak ada pelajaran pada upacara, istirahat, kegiatan, atau waktu yang ditandai tidak tersedia |
| W5 | Mapel yang membutuhkan lab hanya memakai lab yang diizinkan untuk mapel, jurusan, dan kelas itu |
| W6 | JP guru tidak melewati batas maksimal mingguan, juga batas harian bila diisi |
| W7 | Jadwal yang masih bentrok atau belum lengkap tidak bisa difinalkan |
| W8 | JP penugasan tiap guru harus tepat sama dengan targetnya sebelum jadwal difinalkan |

### Diutamakan

| Kode | Aturan |
|---|---|
| U1 | JP dibagi sesuai durasi ideal mapel. Contoh durasi ideal 4: 8 JP menjadi 4+4, 6 JP menjadi 4+2, 7 JP menjadi 4+3 |
| U2 | Pecahan 1 JP dihindari. Contoh 5 JP menjadi 3+2, bukan 4+1 |
| U3 | Bila mapel 2 JP tidak mendapat tempat, blok prioritas 4 JP boleh dipecah menjadi 2+2 |
| U4 | Pecahan 1 JP menjadi pilihan terakhir |
| U5 | Mapel yang sama di satu kelas ditempatkan pada hari berbeda |
| U6 | Jam kosong kelas di tengah hari dan jeda guru dikurangi. Jam kosong tetap boleh ada |

### Perubahan jadwal

- Tujuan kosong: jadwal langsung pindah.
- Tujuan terisi: aplikasi menghitung rekomendasi.
  1. Perubahan paling sedikit.
  2. Mengubah lebih banyak jadwal agar susunan lebih rapi.
  3. Menata ulang lebih luas untuk mendekati susunan ideal.
- Rekomendasi yang hasilnya sama tidak ditampilkan dua kali. Jadi jumlahnya bisa kurang dari tiga.
- Jadwal yang dikunci tidak ikut berpindah.
- Perubahan terakhir bisa diurungkan.

### Konflik

Jadwal yang tidak mendapat tempat masuk ke daftar "Belum terjadwal", lengkap dengan penyebab dan saran. Aplikasi tidak menyembunyikannya dan tidak memaksakan jadwal menjadi final.

## 6. Keluaran

PDF dan Excel untuk: satu sekolah, per guru, per kelas, dan per lab. Setiap dokumen memuat nama sekolah, tahun ajaran, dan nama pejabat berwenang dari halaman Pengaturan.

## 7. Keputusan yang sudah dikonfirmasi

Dikonfirmasi pada 25 Desember 2026.

| No | Pertanyaan | Keputusan |
|---|---|---|
| 20 | Target JP guru | Harus tepat. Kurang atau lebih dari target menahan finalisasi. Draf tetap bisa disusun |
| 21 | Total JP kelas | Wajib. Seluruh JP penugasan harus masuk jadwal |
| 22 | Jam operasional kelas | Sama untuk semua kelas |
| 23 | Upacara | Semua kelas dan guru tidak tersedia |
| 24 | Satu mapel, beberapa guru | Boleh, JP dibagi ke masing-masing guru |
| Tambahan | Isi rekomendasi 3 | Penataan ulang yang lebih luas |

Satu asumsi pelaksanaan: blok boleh melewati istirahat, tetapi dihindari. Bisa dimatikan di Pengaturan.

## 8. Di luar lingkup versi ini

Impor data dari Excel, notifikasi WhatsApp, akun guru yang terhubung ke data guru, dan jadwal guru pengganti.
