# Mengedit profil GitHub

Buka [data/profile.json](data/profile.json) untuk mengganti isi profil. README utama dan gambar SVG dibuat ulang dari file ini. Perubahan langsung pada README utama akan tertimpa.

## Mengisi data

Biarkan teks opsional tetap `""` atau daftar tetap `[]` jika belum ingin menampilkannya. Baris contoh yang kosong juga boleh dibiarkan. Untuk menambah entri, salin objek di dalam daftar dan pisahkan setiap objek dengan koma. Semua isi file ini akan terlihat di repo publik.

| Kolom | Cara mengisi |
| --- | --- |
| `headline`, `tagline` | Judul dan satu kalimat pendek di bawah nama. |
| `now`, `learning` | Hal yang sedang dikerjakan dan dipelajari. |
| `location`, `availability` | Lokasi dan status, misalnya `Open to collaboration`. |
| `email`, `website`, `blog` | Email publik dan URL lengkap berawalan `https://`. |
| `cv` | Ganti file publik di `assets/CV-Hanif.pdf` atau isi URL lengkap berawalan `https://`. Periksa informasi pribadi sebelum membagikan CV. |
| `socials` | Setiap akun berisi `label`, `url`, dan `icon`. Pilihan ikon termasuk `linkedin`, `instagram`, `x`, `discord`, dan `github`. |
| `stack` | Nama kelompok dan daftar teknologi. Ikon dicocokkan otomatis. |
| `experience` | Isi `role` dan `company`. Gunakan `YYYY-MM` atau `YYYY` untuk tanggal. Kosongkan `end` jika masih bekerja di sana. Isi `highlights` dengan daftar pencapaian. |
| `education` | Isi `school`, lalu tambahkan `degree`, `year`, `gpa` serta daftar riset atau kegiatan di `highlights` bila perlu. |
| `certifications` | Isi `name`, `issuer` dan `year` sesuai sertifikat. |
| `projects` | Isi nama dan salah satu dari `repo` atau `url`. Jika keduanya ada, kartu membuka URL demo. |
| `recent_repos` | Atur `limit` antara 0 dan 12. Tambahkan nama repo tanpa pemilik ke `exclude` untuk menyembunyikannya dari daftar terbaru dan aktivitas terakhir. |
| `blog_posts` | Masukkan judul dan tautan artikel. Tanggal opsional menggunakan `YYYY-MM-DD`. |
| `wakatime` | Isi username tanpa `@` jika statistik WakaTime kamu tersedia untuk publik. |

Contoh entri di dalam `projects`

```json
{
  "name": "Portfolio",
  "description": "My portfolio website built with Next.js.",
  "stack": ["Next.js", "TypeScript"],
  "repo": "hanifsyabani/portofolio",
  "url": ""
}
```

## Melihat hasil di komputer

Gunakan Node.js 22. Dari folder utama repo, jalankan `npm --prefix profile ci` sekali setelah mengunduh repo. Setelah mengubah data, jalankan perintah berikut.

```sh
npm --prefix profile run generate -- --offline
```

Buka `profile/preview.html` di browser atau muat ulang tab yang sudah terbuka. Pratinjau mengikuti tema perangkat dan hanya tersimpan di komputer. Mode offline memakai statistik terakhir dari `data/stats.json`.

Untuk mengambil statistik baru, masuk ke GitHub CLI dengan `gh auth login` lalu jalankan `npm --prefix profile run generate`. Jalankan `npm --prefix profile test` untuk memeriksa hasilnya.

## Pembaruan di GitHub

Setelah semua file profil dan [workflow](../.github/workflows/profile.yml) masuk ke branch `main`, GitHub Actions akan membuat ulang profil setiap hari dan ketika data atau kode profil berubah. Kamu juga bisa menjalankannya dari **Actions → Refresh profile → Run workflow**. Workflow memakai token bawaan GitHub dan membutuhkan izin menulis ke `main` untuk menyimpan hasilnya.

Kalender menampilkan 365 hari terakhir. Total kontribusi dijumlahkan per tahun. Persentase bahasa dihitung dari komposisi bahasa repo publik dengan bobot jumlah commit selama 365 hari, lalu dinormalisasi untuk bahasa teratas. Repo fork, arsip, dan repo profil sendiri tidak masuk daftar terbaru. Jika pengambilan data gagal, generator menggunakan statistik terakhir untuk akun yang sama.

## Kredit

Generator dan gaya kartu diadaptasi dari [profil Ilham Ramadhan](https://github.com/ilramdhan/ilramdhan) di folder referensi. Ikon teknologi menggunakan [Simple Icons](https://simpleicons.org/). Lisensi font Bricolage Grotesque, Inter, dan JetBrains Mono ada di [assets/fonts](assets/fonts).
