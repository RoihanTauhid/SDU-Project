# 01 — Product Requirements Document (PRD)

## Daftar Isi
1. [Document Information](#1-document-information)
2. [Product Overview](#2-product-overview)
3. [Product Background](#3-product-background)
4. [Target Users](#4-target-users)
5. [Product Scope](#5-product-scope)
6. [Functional Requirements](#6-functional-requirements)
7. [User Roles and Permissions](#7-user-roles-and-permissions)
8. [User Flow](#8-user-flow)
9. [Business Rules](#9-business-rules)
10. [Non-Functional Requirements](#10-non-functional-requirements)
11. [System Limitations](#11-system-limitations)
12. [Future Development Recommendations](#12-future-development-recommendations)
13. [Acceptance Criteria](#13-acceptance-criteria)

---

## 1. Document Information

| Atribut | Nilai |
|---|---|
| **Product Name** | SDU (Sistem Daur Ulang / Sampah Daur Ulang) |
| **Document Title** | Product Requirements Document (PRD) — Reverse Engineered |
| **Version** | 1.0.0 (Berdasarkan Kondisi Source Code Aktual) |
| **Date** | 2026-12-04 |
| **Documentation Purpose** | Mendokumentasikan tujuan produk, fitur aktual, peran pengguna, alur bisnis, aturan sistem, batasan, serta rekomendasi pengembangan SDU berdasarkan hasil *reverse engineering* source code dan skema database aktual. |
| **Project Status** | **Active / Deployed** *(Terdapat konfigurasi build produksi ke `https://api.sdu-project.web.id/` di `my-app/.env.production` & `my-app/Dockerfile`, serta pipeline CI/CD & Docker Compose).* |

> **Keterangan Klasifikasi Status:**
> - **IMPLEMENTED**: Fitur benar-benar ditemukan dan berjalan utuh di frontend, backend, dan database.
> - **PARTIALLY IMPLEMENTED**: Fitur tersedia di UI/backend, namun sebagian alur masih statis, terdapat ketidaksesuaian minor, atau belum terhubung penuh.
> - **NOT IMPLEMENTED**: Fitur belum ditemukan implementasinya di source code.
> - **INFERRED**: Informasi disimpulkan dari struktur/teks aplikasi, tidak dinyatakan secara eksplisit sebagai spesifikasi tertulis.

---

## 2. Product Overview

### 2.1 Deskripsi Aplikasi
**SDU (Sistem Daur Ulang)** adalah aplikasi web *full-stack* (SPA React + REST API Express.js + MySQL + Redis) yang mengelola layanan pengajuan penjemputan sampah daur ulang anorganik dari rumah tangga warga ke depo pengelola dengan imbalan finansial berdasarkan bobot dan kategori material.

### 2.2 Tujuan Aplikasi
1. Mempermudah warga menyetorkan sampah terpilah langsung dari rumah dengan penentuan titik koordinat GPS pada peta digital.
2. Menyediakan transparansi estimasi tarif sampah per 100 gram / per kilogram serta insentif bonus target berat.
3. Menyediakan sistem verifikasi identitas warga berbasis NIK dan foto KTP oleh Admin sebelum akun diaktifkan.
4. Mengelola proses operasional penjemputan secara terpadu: pemantauan status transaksi (`Menunggu` → `Diproses` → `Dijemput` → `Selesai`), penugasan kurir/armada, navigasi rute GPS kurir, hingga arsip slip/struk digital.

### 2.3 Masalah yang Ingin Diselesaikan
Berdasarkan teks pada `LandingPage.jsx`, `Register.jsx`, dan alur di `server.js` *(INFERRED dari copywriting & implementasi UI)*:
- Warga kesulitan mencari atau mengantar langsung sampah anorganik terpilah ke tempat penampungan/pengepul.
- Ketidakjelasan harga material daur ulang akibat rantai perantara dan kurangnya transparansi pencatatan penimbangan serta pencairan dana.
- Kebutuhan depo akan validitas identitas dan alamat warga (menghindari akun fiktif/dummy) serta koordinasi armada penjemput ke lokasi yang akurat.

### 2.4 Solusi yang Diberikan
- **Portal Warga**: Pengajuan penjemputan mandiri berbasis peta interaktif (Leaflet + Browser Geolocation), kalkulator harga real-time + progress bar bonus target, tracking progres penjemputan, serta arsip struk digital yang dapat dicetak.
- **Panel Operasional Admin**: Dashboard analitik (KPI, status pipeline, grafik bulanan & komposisi komoditas), verifikasi KTP pendaftar, pengelolaan master tarif + log audit perubahan harga + pengaturan target bonus, pengelolaan armada kurir, serta dispatch penugasan kurir ke transaksi.
- **Dashboard Mobile Kurir**: Daftar tugas aktif & selesai, status ketersediaan kurir, integrasi Google Maps untuk rute penjemputan, integrasi WhatsApp untuk menghubungi warga, dan konfirmasi penyelesaian tugas.

### 2.5 Nilai Utama Produk
- Penjemputan langsung ke titik GPS depan rumah tanpa biaya jemput.
- Kalkulasi transparan berbasis satuan presisi per 100 gram (dikonversi ke Kg = 10x).
- Insentif bonus target volume (`target_bonus`) untuk mendorong setoran dalam jumlah lebih besar.
- Bukti digital transaksi (Slip Penimbangan / Struk SDU) yang dapat dicetak.

---

## 3. Product Background

- **Konteks Penggunaan** *(INFERRED dari `LandingPage.jsx`, `AdminSidebars.jsx`, `KurirDashboard.jsx`)*: Layanan ditujukan untuk operasional bank/depo sampah daur ulang di wilayah lokal Indonesia (dalam copywriting ditemukan referensi wilayah *Padang Raya, Sawahlunto, Solok*, serta fallback default koordinat peta di *Jakarta* pada `MapPicker.jsx` dan *Padang*/*Surabaya*/*Pekanbaru* pada beberapa fallback pencarian Maps).
- **Kebutuhan yang Melandasi** *(INFERRED)*: Digitalisasi pencatatan transaksi setoran warga yang sebelumnya manual menjadi berbasis aplikasi web agar status penjemputan, histori tarif, data warga terverifikasi KTP, dan penugasan kurir tercatat secara terpusat di database MySQL.

---

## 4. Target Users

Berdasarkan kolom `role ENUM('admin', 'user', 'kurir')` pada tabel `user` dan *route guards* di frontend (`ProtectedRoute.jsx`, `AdminRoute.jsx`, `KurirRoute.jsx`), terdapat **3 role pengguna terautentikasi** serta **pengunjung publik (Guest)**:

| Role | Deskripsi Aktual | Karakteristik & Kebutuhan |
|---|---|---|
| **Guest (Pengunjung Publik)** | Pengguna belum login yang mengakses `/` (`LandingPage`), `/login`, dan `/register`. | Melihat informasi layanan, estimasi harga katalog, statistik agregat sistem, dan melakukan registrasi akun warga baru atau login. |
| **Warga (`user`)** | Pengguna rumah tangga/penyetor yang mendaftar melalui `/register` dan telah berstatus `verified`. | Mengajukan penjemputan sampah dengan GPS dan foto bukti, memantau status penjemputan, melihat riwayat & struk cetak, melihat grafik komposisi sampah pribadi, serta memperbarui profil & password. |
| **Admin (`admin`)** | Pengelola operasional depo daur ulang. *(Pembuatan akun admin tidak ada di UI registrasi; akun admin tersedia langsung di database)*. | Memverifikasi KTP pendaftar baru, memantau statistik operasional depo, mengelola status transaksi dan menugaskan kurir, mengelola armada kurir, mengatur tarif beli per kategori & program bonus target, serta memantau audit log harga. |
| **Kurir (`kurir`)** | Petugas lapangan/driver penjemput yang akunnya dibuat dan dikelola oleh Admin melalui menu Kelola Kurir. | Melihat tugas penjemputan yang ditugaskan kepadanya, menavigasi rute via Google Maps, menghubungi warga lewat WhatsApp, mengubah status ketersediaan (`tersedia`/`bertugas`), menyelesaikan tugas, dan mengganti password akunnya. |

---

## 5. Product Scope

### 5.1 Modul Utama & Fitur yang Tersedia (Dalam Ruang Lingkup Aktual)
1. **Modul Publik & Autentikasi**: Landing page informatif + statistik dinamis, Login multi-role (menggunakan username atau nomor HP), Registrasi warga formal (16-digit NIK, foto profil, foto KTP) dengan antrean verifikasi.
2. **Modul Portal Warga**: Dashboard ringkasan warga (tracking order aktif/terakhir, KPI carousel/grid, layanan cepat, modal daftar tarif & panduan pilah, tabel transaksi terkini, donut chart komposisi sampah), Form Pengajuan Setor Sampah (kategori, kalkulator berat & bonus target, MapPicker GPS, upload foto, modal konfirmasi), Riwayat Transaksi (filter, search, sort, tabel/grid toggle, pagination, modal detail & slip), Struk Digital & Cetak (`window.print()`), serta Profil & Ubah Password.
3. **Modul Panel Admin**: Dashboard KPI & grafik (Bar bulanan + Doughnut komposisi), Kelola Transaksi & Dispatch Penugasan Kurir, Kelola Master Tarif + Target Bonus + Audit Log Harga (export CSV), Kelola Armada Kurir (CRUD + upload dokumen KTP/pasfoto/kendaraan + toggle status), Kelola & Verifikasi KTP Warga (approve/reject dengan catatan), serta Profil Admin.
4. **Modul Portal Kurir**: Dashboard mobile kurir (`KurirDashboard`), daftar tugas aktif/selesai, shortcut Google Maps & WhatsApp, tombol selesaikan penjemputan, toggle status kurir, dan ubah password.

### 5.2 Batasan & Fitur yang Belum Tersedia (`NOT IMPLEMENTED`)
- Lupa Password / Reset Password melalui OTP/Email/WhatsApp.
- Autentikasi token sesi backend (JWT / server-side session) dan enkripsi password (hashing).
- Pembayaran *payment gateway* otomatis / pencairan e-wallet terintegrasi API bank (pencairan bersifat pencatatan operasional tunai/transfer manual di lapangan).
- Penimbangan ulang aktual oleh kurir via aplikasi (kurir hanya menyelesaikan status tugas, tidak mengedit berat atau total harga transaksi yang diajukan warga).
- Notifikasi push / real-time WebSocket (ikon lonceng notifikasi pada Navbar & AdminLayout hanya bertindak sebagai tautan navigasi ke `/riwayat` atau `/admin/transaksi`).
- Search bar global pada topbar `AdminLayout` (`Cari tiket, transaksi, atau mitra...`) belum memiliki logic pencarian.
- Halaman khusus untuk tautan footer `#kebijakan`, `#syarat`, `#bantuan` pada `LandingPage`.

---

## 6. Functional Requirements

### FR-001 — Halaman Landing Page Publik
- **Nama Fitur**: Landing Page Informasi & Statistik Publik
- **Deskripsi**: Menampilkan profil layanan SDU, katalog 6 kategori sampah, 4 langkah cara kerja, statistik dampak kolaborasi, testimoni, kalkulator simulasi statis, serta tombol CTA menuju transaksi/login.
- **Aktor**: Guest / Warga
- **Input**: Request otomatis `GET /statistik-landing-page` saat halaman dimuat.
- **Proses**: Backend menghitung jumlah transaksi, total berat (`SUM(berat)`), dan total warga `verified`; jika gagal/kosong, frontend memakai data fallback baseline.
- **Output**: Tampilan landing page responsif desktop & mobile (4 floating bubble pada gambar hero di mobile).
- **Kondisi / Validasi**: Beberapa angka dampak (`Rp 215,8 Jt+`, kepuasan `99.2%`), kartu katalog estimasi range harga, testimoni, serta simulasi nilai di CTA bersifat statis di `LandingPage.jsx`. Field `totalKategori` dari backend (`5`) tidak dipakai karena kartu katalog di-render statis (6 kategori).
- **Status**: **PARTIALLY IMPLEMENTED** (Statistik transaksi, berat, pengguna dari API; konten katalog, estimasi pendapatan, simulasi, link footer, dan beberapa metrik masih statis).

### FR-002 — Registrasi Akun Warga dengan Verifikasi KTP
- **Nama Fitur**: Pendaftaran Warga Baru
- **Deskripsi**: Warga mendaftarkan akun baru dengan mengisi identitas formal serta mengunggah foto profil dan foto KTP agar dapat diverifikasi oleh Admin.
- **Aktor**: Guest
- **Input**: `nama`, `nik` (16 digit), `username`, `no_hp`, `alamat`, `password`, `confirmPassword`, file `foto_profil`, file `foto_ktp` (form multipart).
- **Proses**: Frontend memvalidasi format isian dan batas ukuran gambar maksimal 5 MB. Backend (`POST /register`) memvalidasi ulang kelengkapan, regex NIK `^\d{16}$`, regex username `^[a-z0-9_.-]{3,30}$`, panjang password minimal 6 karakter, validasi file gambar (`jpeg|jpg|png|webp`, maks 5 MB), mengecek duplikasi `no_hp`/`username`/`nik`, lalu menyimpan ke tabel `user` dengan `role = 'user'` dan `status_verifikasi = 'pending'`. File di-rollback (`fs.unlinkSync`) jika validasi/insert gagal.
- **Output**: Respons `201 Created` dan tampilan kartu sukses 3 langkah status verifikasi.
- **Status**: **IMPLEMENTED**.

### FR-003 — Login Multi-Role & Pengecekan Status Akun
- **Nama Fitur**: Autentikasi Multi-Role
- **Deskripsi**: Pengguna (`user`, `admin`, `kurir`) login menggunakan `username` atau `no_hp` serta `password`.
- **Aktor**: Warga, Admin, Kurir
- **Input**: `identifier` (username atau no_hp) dan `password` dikirim ke `POST /login`.
- **Proses**:
  - Backend mencocokkan `(no_hp = ? OR username = ?) AND password = ?`.
  - Jika `role === 'user'` dan `status_verifikasi === 'pending'` atau `'rejected'`, backend menolak login (`403 Forbidden`) disertai pesan/alasan penolakan.
  - Jika `role === 'kurir'`, backend mengambil data dari tabel `kurir` (`kurir_id`, `kurir`); jika `status === 'nonaktif'`, login ditolak (`403 Forbidden`).
  - Frontend menyimpan objek `user` ke `localStorage` dan mengarahkan sesuai role (`/dashboard`, `/admin/dashboard`, atau `/kurir/dashboard`).
- **Kondisi / Validasi**: Tidak ada token JWT/session server-side; password dibandingkan plaintext.
- **Status**: **IMPLEMENTED** *(dengan catatan keamanan plaintext & client-side session pada Bagian 11)*.

### FR-004 — Dashboard Ringkasan Warga
- **Nama Fitur**: Dashboard Portal Warga
- **Deskripsi**: Menampilkan sapaan pengguna, banner pelacakan penjemputan aktif/terakhir, tombol ajukan setor, 3 kartu KPI (carousel horizontal di mobile `<= 768px`, grid 3 kolom di desktop), 4 kartu Layanan Cepat (2x2 grid di mobile), tabel 5 setoran terkini, grafik donat komposisi sampah, serta modal Daftar Tarif dan Panduan Pilah.
- **Aktor**: Warga (`user`)
- **Input**: `user.id` dari `localStorage` memanggil paralel `GET /dashboard/user/:userId`, `GET /transaksi/user/:userId`, dan `GET /harga`.
- **Proses**: Menghitung total Kg (`totalBerat / 1000`), mencari transaksi aktif (`status !== 'Selesai'`) atau terakhir untuk tracking banner & stepper (`Dikonfirmasi` → `Dijemput` → `Selesai`), serta agregasi berat per kategori untuk Doughnut chart.
- **Kondisi / Validasi**: Beberapa teks badge KPI (`+3 bulan ini`, `Tingkat sukses 100%`, `Bank & Gopay`) dan ETA kurir (`14.15 WIB (~12 Menit)`) bersifat statis.
- **Status**: **IMPLEMENTED** *(dengan label badge KPI & ETA statis)*.

### FR-005 — Pengajuan Penjemputan / Setor Sampah
- **Nama Fitur**: Form Pengajuan Setor Sampah & Kalkulator Bonus
- **Deskripsi**: Warga memilih kategori sampah, mengatur perkiraan berat (minimal 2 Kg), melihat estimasi pendapatan + progress target bonus, menulis catatan, mengunggah foto sampah, memilih titik GPS pada peta interaktif (`MapPicker`), memilih slot waktu jemput (Pagi/Sore), dan mengonfirmasi pengajuan lewat modal popup.
- **Aktor**: Warga (`user`)
- **Input**: `kategori`, `berat` (Kg, dikonversi ke gram `berat * 1000`), `keterangan` + slot waktu, `lokasi`, `latitude`, `longitude`, file `foto`.
- **Proses**:
  1. Memuat tarif (`GET /harga`), target bonus (`GET /target-bonus`), dan alamat default user (`GET /user/:id`).
  2. Menghitung `baseTotalHarga = Math.round((beratGram / 100) * harga100gr)` dan menambahkan `bonus` bila `is_active` aktif dan `beratKg >= min_berat`.
  3. Saat konfirmasi: upload foto ke `POST /upload-foto` untuk mendapatkan `filename`, lalu kirim payload ke `POST /transaksi`.
  4. Backend memeriksa ulang `status_verifikasi === 'verified'` untuk role `'user'`, lalu menyimpan dengan `status = 'Menunggu'`.
- **Output**: Notifikasi sukses dan redirect ke `/dashboard`.
- **Kondisi / Validasi**: Berat minimal 2 Kg; wajib ada lokasi teks, koordinat peta (`latitude` & `longitude`), dan foto bukti; `POST /upload-foto` tidak memiliki limit/fileFilter di Multer.
- **Status**: **IMPLEMENTED**.

### FR-006 — Riwayat Transaksi Warga (Filter, Pencarian, Urut, Slip & Detail)
- **Nama Fitur**: Riwayat Setoran Sampah
- **Deskripsi**: Warga menelusuri seluruh riwayat transaksi dengan ringkasan 4 metrik, filter status tab, pencarian kata kunci, filter kategori, pengurutan (terbaru, terlama, nominal, berat), toggle tampilan Tabel/Kartu, pagination (6 item/halaman), modal Rincian Transaksi + Google Maps + WhatsApp Admin, dan modal Slip Digital yang dapat dicetak.
- **Aktor**: Warga (`user`)
- **Input**: `GET /transaksi/user/:userId`.
- **Proses**: Filtering, sorting, dan pagination diproses seluruhnya di sisi client (`useMemo`).
- **Status**: **IMPLEMENTED**.

### FR-007 — Arsip Struk & Bukti Penimbangan Digital
- **Nama Fitur**: Halaman Struk Digital
- **Deskripsi**: Menampilkan arsip resmi struk transaksi warga (`STRUK-SDU-XXXX`), total struk terbit, total dana dicairkan (khusus transaksi `Selesai`), filter tab (`Semua`, `Selesai`, `Aktif`), pencarian, serta popup slip resmi lengkap dengan rincian dasar + bonus target dan tombol `Cetak Struk (PDF)` (`window.print()`).
- **Aktor**: Warga (`user`)
- **Input**: `GET /transaksi/user/:userId`.
- **Status**: **IMPLEMENTED**.

### FR-008 — Kelola Profil & Ubah Password Pengguna
- **Nama Fitur**: Profil Pengguna & Keamanan Password
- **Deskripsi**: Warga (`/profil`) dan Admin (`/admin/profil`) dapat melihat username & NIK (read-only), memperbarui nama, nomor HP/WA, alamat, foto profil, serta mengganti password melalui `ProfilComponent`. Kurir dapat mengganti password melalui modal di `KurirDashboard`.
- **Aktor**: Warga, Admin, Kurir (ubah password)
- **Input**:
  - Profil: `nama`, `no_hp`, `alamat`, file `foto` (`POST /upload-profil`, `PUT /user/:id`).
  - Password: `currentPassword`, `newPassword`, `confirmPassword` (`PUT /user/:id/password`).
- **Proses**: Validasi password minimal 6 karakter, cocok dengan konfirmasi, berbeda dari password lama, dan verifikasi `currentPassword` dengan kolom `password` di DB, lalu update `user` + sinkronisasi `localStorage` untuk profil.
- **Status**: **IMPLEMENTED**.

### FR-009 — Dashboard Analitik Admin
- **Nama Fitur**: Admin Dashboard Operasional
- **Deskripsi**: Menampilkan alert banner jika ada warga menunggu verifikasi KTP, 4 kartu KPI global (`totalTransaksi`, `totalUser`, `totalBerat`, `totalPendapatan`), 4 kartu pipeline status transaksi (`Menunggu`, `Diproses`, `Dijemput`, `Selesai`), daftar 5 transaksi terkini, 5 pendaftar/warga terbaru, serta grafik batang bulanan dan grafik donat komposisi kategori.
- **Aktor**: Admin (`admin`)
- **Input**: `GET /admin/dashboard`, `GET /admin/status-transaksi`, `GET /admin/transaksi-terbaru`, `GET /admin/user-terbaru`, `GET /admin/grafik-transaksi`, `GET /admin/grafik-kategori`.
- **Kondisi / Validasi**: `CardGrafik.jsx` memiliki data fallback statis jika array API kosong, serta badge statis `+28% Kuartal Ini`.
- **Status**: **IMPLEMENTED**.

### FR-010 — Kelola Transaksi & Dispatch Kurir (Admin)
- **Nama Fitur**: Manajemen Transaksi & Penugasan Kurir
- **Deskripsi**: Admin memfilter transaksi (status pill, search, kategori, tanggal), melihat pagination (10 item/halaman), mengubah status transaksi via dropdown, membuka detail transaksi + rute GPS Google Maps + kontak WhatsApp warga/kurir, serta menugaskan atau mengganti kurir penjemput.
- **Aktor**: Admin (`admin`)
- **Input**: `GET /admin/transaksi/`, `GET /admin/kurir`, `PUT /admin/transaksi/:id`, `PUT /admin/transaksi/:id/tugaskan-kurir`.
- **Proses**:
  - Menugaskan kurir mengubah `transaksi.kurir_id`, mengubah status transaksi (default ke `'Dijemput'`), dan mengubah status kurir menjadi `'bertugas'` (kecuali `'nonaktif'`).
  - Mengubah status transaksi menjadi `'Selesai'` otomatis mengecek sisa order aktif (`Dijemput`/`Diproses`) kurir tersebut; jika 0, status kurir dikembalikan ke `'tersedia'`.
- **Status**: **IMPLEMENTED**.

### FR-011 — Kelola Master Tarif, Target Bonus & Audit Log Harga (Admin)
- **Nama Fitur**: Manajemen Harga Komoditas, Bonus Volume & Log Audit
- **Deskripsi**: Admin mengelola tarif beli per 100 gram (kalkulasi live 10x per Kg), menambah kategori sampah baru, mengatur program Target Bonus (`min_berat`, `bonus`, toggle `is_active`), memantau tabel riwayat perubahan harga (`log_harga`), serta mengekspor log audit ke file CSV (`SDU_Audit_Tarif_Master.csv`).
- **Aktor**: Admin (`admin`)
- **Input**: `GET /admin/harga`, `GET /admin/harga/logs`, `POST /admin/harga`, `PUT /admin/harga/:id`, `GET /target-bonus`, `PUT /admin/target-bonus`.
- **Proses**: Perubahan harga atau target bonus otomatis menginvalidasi cache Redis (`cache:harga_sampah` / `cache:target_bonus`). Pada `PUT /admin/harga/:id`, bila harga lama ≠ harga baru, sistem mencatat ke `log_harga`.
- **Status**: **IMPLEMENTED**.

### FR-012 — Kelola Armada Kurir (Admin)
- **Nama Fitur**: Manajemen Kurir & Akun Operasional
- **Deskripsi**: Admin melihat statistik armada, memfilter kurir (status & jenis kendaraan), menambah kurir baru (otomatis membuat akun login di tabel `user` dengan `role = 'kurir'` dan profil di tabel `kurir`), mengedit data/password/foto dokumen (`foto_ktp`, `foto_kurir`, `foto_kendaraan`), melihat lightbox preview berkas, toggle aktif/nonaktif kurir, dan menghapus kurir secara permanen.
- **Aktor**: Admin (`admin`)
- **Input**: `GET /admin/kurir`, `POST /admin/kurir`, `PUT /admin/kurir/:id`, `PUT /admin/kurir/:id/status`, `DELETE /admin/kurir/:id`.
- **Status**: **IMPLEMENTED**.

### FR-013 — Kelola & Verifikasi KTP Warga (Admin)
- **Nama Fitur**: Direktori Warga & Verifikasi Identitas KTP
- **Deskripsi**: Admin memfilter pendaftar (`Semua`, `pending`, `verified`, `rejected`), mencari warga, melihat metrik dan histori transaksi warga per individu (`/admin/user/:id`), memeriksa data formal vs foto KTP (termasuk zoom lightbox), lalu menyetujui (`verified`) atau menolak (`rejected`) dengan pilihan template alasan/catatan penolakan.
- **Aktor**: Admin (`admin`)
- **Input**: `GET /admin/user`, `GET /admin/user/:id`, `PUT /admin/user/:id/verifikasi`.
- **Status**: **IMPLEMENTED**.

### FR-014 — Portal Operasional Kurir
- **Nama Fitur**: Dashboard Kurir Lapangan
- **Deskripsi**: Kurir melihat identitas armada, toggle status operasional (`tersedia` ↔ `bertugas`), ringkasan tugas aktif/selesai/total berat selesai, daftar tugas tab `Tugas Penjemputan` dan `Riwayat Selesai`, tombol `Rute Maps` (Google Maps), `Chat WA` ke warga, tombol `Selesaikan` tugas dengan konfirmasi inline, serta modal ubah password kurir.
- **Aktor**: Kurir (`kurir`)
- **Input**: `GET /kurir/profil/:userId`, `GET /kurir/tugas/:kurirId`, `PUT /kurir/transaksi/:id/status`, `PUT /admin/kurir/:id/status`, `PUT /user/:id/password`.
- **Kondisi / Validasi**: **Bug ditemukan**: `KurirDashboard.jsx` membaca `item.total_harga` (padahal kolom database dan JSON API bernama `totalharga`), sehingga nominal tebusan warga pada kartu tugas kurir selalu tampil `Rp 0`.
- **Status**: **PARTIALLY IMPLEMENTED** (Alur utama berjalan, namun tampilan nominal `TEBUSAN WARGA` / `NILAI DITERIMA` terdampak bug nama properti `total_harga` vs `totalharga`).

---

## 7. User Roles and Permissions

| Fitur / Akses | Guest | Warga (`user`) | Kurir (`kurir`) | Admin (`admin`) | Catatan Implementasi |
|---|:---:|:---:|:---:|:---:|---|
| Melihat Landing Page (`/`) & Statistik Publik | ✓ | ✓ | ✓ | ✓ | Publik |
| Registrasi Akun Warga (`/register`) | ✓ | ✓ | ✓ | ✓ | Menghasilkan akun `user` status `pending` |
| Login (`/login`, `/admin/login`) | ✓ | ✓ | ✓ | ✓ | `/admin/login` merender komponen `Login` yang sama |
| Dashboard Warga, Setor Sampah, Riwayat, Struk, Profil | ✗ | ✓ *(harus `verified`)* | ✗ *(berpotensi loop redirect)* | ✗ *(redirect ke `/admin/dashboard`)* | Dijaga `ProtectedRoute.jsx` di client |
| Dashboard Kurir (`/kurir/dashboard`) | ✗ | ✗ | ✓ *(tidak `nonaktif`)* | ✗ | Dijaga `KurirRoute.jsx` di client |
| Panel Admin (`/admin/*`) | ✗ | ✗ | ✗ | ✓ | Dijaga `AdminRoute.jsx` di client |
| Mengubah Password Akun Sendiri | ✗ | ✓ | ✓ | ✓ | Via `PUT /user/:id/password` |
| Verifikasi KTP Warga | ✗ | ✗ | ✗ | ✓ | Route frontend dijaga `AdminRoute`; endpoint backend belum punya middleware auth |
| Kelola Harga, Target Bonus, Kurir, Semua Transaksi | ✗ | ✗ | ✗ | ✓ | Route frontend dijaga `AdminRoute`; endpoint backend belum punya middleware auth |

---

## 8. User Flow

### 8.1 Alur Autentikasi & Verifikasi Akun
```mermaid
flowchart TD
    A["Pengguna membuka /register"] --> B["Isi data formal + upload Foto Profil & KTP"]
    B --> C{"Validasi Frontend & Backend Lolos?"}
    C -- "Tidak" --> D["Tampilkan Pesan Error / Hapus File Sementara"]
    C -- "Ya" --> E["Simpan ke tabel user status_verifikasi = pending"]
    E --> F["Admin buka /admin/user/:id"]
    F --> G{"Keputusan Verifikasi Admin"}
    G -- "Setujui" --> H["status_verifikasi = verified"]
    G -- "Tolak + Catatan" --> I["status_verifikasi = rejected"]
    H --> J["User Login di /login -> Masuk /dashboard"]
    I --> K["Login Ditolak 403 + Alasan Penolakan"]
```

### 8.2 Alur Penjemputan Sampah End-to-End (Warga → Admin → Kurir)
```mermaid
flowchart LR
    U1["Warga: Ajukan Setor di /transaksi"] --> U2["Pilih Kategori, Berat >= 2 Kg, GPS, Foto"]
    U2 --> U3["Upload Foto + POST /transaksi (status: Menunggu)"]
    U3 --> A1["Admin: Lihat di /admin/transaksi"]
    A1 --> A2["Admin: Tugaskan Kurir (status: Dijemput, kurir: bertugas)"]
    A2 --> K1["Kurir: Lihat Order di /kurir/dashboard"]
    K1 --> K2["Buka Google Maps / Chat WA Warga"]
    K2 --> K3["Klik Selesaikan (status: Selesai)"]
    K3 --> K4["Backend cek sisa tugas aktif kurir: jika 0 -> kurir: tersedia"]
    K4 --> U4["Warga: Lihat status Selesai & cetak Struk di /struk"]
```

---

## 9. Business Rules

1. **Verifikasi KTP Wajib Sebelum Login & Transaksi**:
   - Diimplementasikan di `POST /register` (`status_verifikasi = 'pending'`), `POST /login` (menolak `pending` dan `rejected` dengan HTTP `403`), `POST /transaksi` (memverifikasi `role === 'user'` harus berstatus `verified`), serta `ProtectedRoute.jsx`.
2. **Validasi Identitas Formal Pendaftar**:
   - Diimplementasikan di `Register.jsx` dan `POST /register`: NIK wajib 16 digit numerik (`^\d{16}$`), username huruf kecil 3–30 karakter (`^[a-z0-9_.-]{3,30}$`), password minimal 6 karakter, wajib mengunggah foto profil dan foto KTP (maks 5 MB, format gambar), serta NIK, username, dan nomor HP tidak boleh duplikat.
3. **Aturan Minimal Berat & Perhitungan Harga**:
   - Diimplementasikan di `Transaksi.jsx`: berat minimal pengajuan adalah **2.0 Kg** (`2000` gram).
   - Basis harga master pada tabel `harga_sampah` disimpan dalam satuan **per 100 gram**. Harga per Kg ditampilkan sebagai `harga100gr * 10`.
   - Rumus harga dasar: `Math.round((beratGram / 100) * harga100gr)`.
4. **Aturan Program Target Bonus**:
   - Diimplementasikan di `Transaksi.jsx` dan `AdminHarga.jsx` (disimpan di tabel `target_bonus` id=1): jika `is_active` aktif (`1`), `nominalBonus > 0`, dan `beratKg >= min_berat`, maka bonus tunai otomatis ditambahkan ke `totalharga` dan dicatat di kolom `transaksi.bonus`.
5. **Siklus Status Transaksi**:
   - Nilai status transaksi yang digunakan di sistem: `Menunggu` → `Diproses` → `Dijemput` → `Selesai`.
   - Pada stepper visual warga (`Dashboard.jsx` & `Riwayat.jsx`), `Menunggu`/`Diproses` memposisikan langkah pada indeks `0` (`Dikonfirmasi`), `Dijemput` pada indeks `1`, dan `Selesai` pada indeks `2`.
6. **Sinkronisasi Otomatis Status Beban Kurir**:
   - Diimplementasikan di `PUT /admin/transaksi/:id/tugaskan-kurir`, `PUT /admin/transaksi/:id`, dan `PUT /kurir/transaksi/:id/status`:
     - Saat kurir ditugaskan ke transaksi, status kurir diubah menjadi `'bertugas'` (selama tidak `'nonaktif'`).
     - Kurir yang sedang `'bertugas'` tetap bisa menerima penugasan ganda (*multi-order*), namun kurir `'nonaktif'` tidak dapat dipilih di modal penugasan dan tidak dapat login.
     - Saat transaksi diubah menjadi `'Selesai'`, backend menghitung transaksi lain milik kurir dengan status `IN ('Dijemput', 'Diproses')`; jika berjumlah `0`, status kurir otomatis dikembalikan ke `'tersedia'`.
7. **Audit Trail Perubahan Harga**:
   - Diimplementasikan di `PUT /admin/harga/:id`: setiap perubahan tarif di mana `oldPrice !== newPrice` wajib mencatat baris baru ke tabel `log_harga` (`kategori`, `harga_lama`, `harga_baru`, `diubah_oleh`, `role`).

---

## 10. Non-Functional Requirements

| Aspek | Kondisi Aktual yang Diterapkan | Rekomendasi (Belum Diterapkan) |
|---|---|---|
| **Security** | - Parameterized SQL queries (`?`) di `server.js` mencegah SQL Injection.<br>- Whitelist CORS origin via `CORS_ORIGIN`.<br>- Filter tipe & ukuran file (5 MB) pada `uploadRegister` & `uploadKurir`.<br>- Client-side route guards (`ProtectedRoute`, `AdminRoute`, `KurirRoute`). | - Password hashing (`bcrypt`) belum diterapkan (masih plaintext).<br>- Belum ada autentikasi JWT/session & middleware otorisasi role di endpoint backend.<br>- `upload` & `uploadProfil` belum memiliki filter file/limit ukuran.<br>- Terdapat file legacy `serverPostgreSQL.js` dengan kredensial hardcoded. |
| **Performance** | - Redis in-memory caching untuk `GET /harga` dan `GET /target-bonus` (TTL 3600 detik) dengan cache invalidation saat `POST`/`PUT`.<br>- Connection pool MySQL (`connectionLimit: 10`).<br>- Nginx static asset caching 30 hari & `useMemo` filtering di frontend. | - Tambahkan index database pada kolom `transaksi.user_id`, `transaksi.kurir_id`, `transaksi.status`, dan `user.status_verifikasi`.<br>- Pertimbangkan server-side pagination untuk dataset transaksi & user yang membesar. |
| **Reliability** | - Graceful fallback jika Redis mati/belum siap (backend tetap melayani langsung dari MySQL).<br>- Healthcheck endpoint `GET /health` & Docker healthcheck MySQL. | - Gunakan SQL Transaction (`BEGIN`/`COMMIT`/`ROLLBACK`) untuk operasi multi-tabel seperti `POST /admin/kurir` dan `DELETE /admin/kurir/:id`. |
| **Usability & Responsive Design** | - Breakpoint CSS responsif (`1024px`, `960px`/`900px`, `768px`, `640px`, `480px`, `375px`/`360px`) di hampir seluruh halaman.<br>- Layout khusus mobile pada LandingPage, Dashboard (KPI carousel horizontal & 2x2 grid Layanan Cepat), Riwayat (2x2 summary grid), Login (tombol kembali ke beranda), serta tampilan mobile-first di `KurirDashboard`.<br>- Media print styling (`@media print`) di `Struk.css` dan `Riwayat.css`. | - Perlu pengujian visual lintas resolusi secara berkala.<br>- Perbaiki bug `total_harga` vs `totalharga` di `KurirDashboard.jsx`. |
| **Maintainability** | - Pemisahan API client frontend ke folder `my-app/src/services/` dan konfigurasi terpusat di `config/api.js`.<br>- Pipeline CI GitHub Actions untuk `npm run build` dan `node -c server.js`. | - Seluruh backend (~1790 baris) masih berada dalam satu file `server.js`; perlu dipecah ke `routes/`, `controllers/`, `middleware/`.<br>- Bersihkan komponen frontend & file backend legacy yang tidak terpakai. |

---

## 11. System Limitations

1. **Keamanan Sesi & Password**: Tidak ada mekanisme JWT/session cookie di backend, sehingga endpoint sensitif (`/admin/*`, `/kurir/*`, `/user/:id`) dapat dipanggil langsung via HTTP tanpa token, dan password disimpan dalam plaintext.
2. **Validasi Perhitungan Transaksi di Server**: `POST /transaksi` menerima nilai `harga100gr`, `totalharga`, dan `bonus` langsung dari payload `req.body` client tanpa menghitung ulang atau memvalidasinya terhadap tabel `harga_sampah` dan `target_bonus` di server.
3. **Bug Tampilan Nominal di KurirDashboard**: `KurirDashboard.jsx` mengakses properti `item.total_harga`, sementara database/API mengembalikan `totalharga`, menyebabkan nominal tebusan di portal kurir terbaca `0`.
4. **Sidebar & Layout Belum Sinkron Real-Time**:
   - Badge notifikasi pada `AdminSidebars.jsx` hanya dimuat sekali saat mount.
   - Input search topbar pada `AdminLayout.jsx` bersifat dekoratif/belum terhubung ke state pencarian.
5. **Kolom `created_at` pada `sdu_db.sql`**: Kolom `created_at` di tabel `user` dan `transaksi` didefinisikan dengan `ON UPDATE CURRENT_TIMESTAMP`, sehingga timestamp pembuatan data berubah setiap kali status di-update.
6. **Ketiadaan Automated Testing**: Belum ada unit test, integration test, maupun E2E test di frontend maupun backend.

---

## 12. Future Development Recommendations

1. **Prioritas Kritis (Keamanan & Integritas Data)**:
   - Implementasikan hashing password menggunakan `bcrypt` pada registrasi, login, tambah/edit kurir, dan ubah password.
   - Terapkan autentikasi JWT (atau session) beserta middleware verifikasi token & role (`requireAuth`, `requireAdmin`, `requireKurir`) di seluruh route backend.
   - Hitung ulang `harga100gr`, `totalharga`, dan `bonus` secara server-side pada `POST /transaksi` agar tidak bisa dimanipulasi dari client.
   - Hapus file `backend/serverPostgreSQL.js` atau bersihkan kredensial yang tersimpan di dalamnya, dan pastikan file sensitif tidak pernah masuk riwayat Git.
2. **Perbaikan Bug & Konsistensi Fungsional**:
   - Perbaiki `item.total_harga` menjadi `item.totalharga` pada `KurirDashboard.jsx`.
   - Perbaiki `ProtectedRoute.jsx` agar role `kurir` diarahkan ke `/kurir/dashboard` (bukan `/admin/dashboard` yang memicu loop redirect).
   - Hitung `totalKategori` secara dinamis (`SELECT COUNT(*) FROM harga_sampah`) pada `/statistik-landing-page`, dan sinkronkan `LandingPage.jsx` dengan data `/harga` dari API.
   - Hapus atribut `ON UPDATE CURRENT_TIMESTAMP` pada kolom `created_at` tabel `user` dan `transaksi`.
3. **Pengembangan Fitur Lanjutan**:
   - Fitur edit/konfirmasi berat timbangan aktual oleh kurir saat penjemputan lapangan.
   - Mekanisme lupa password (reset password via WhatsApp OTP atau email).
   - Fungsionalkan topbar search di `AdminLayout.jsx` serta pembersihan file upload lama saat foto profil/transaksi diperbarui.

---

## 13. Acceptance Criteria

### 13.1 Kriteria yang Sudah Diverifikasi melalui Inspeksi Kode / Build (`VERIFIED VIA BUILD / CODE`)
- [x] **AC-001 (Build Frontend)**: `npm run build` di `my-app/` menghasilkan bundle statis tanpa error dan menyertakan `VITE_API_URL` produksi (`api.sdu-project.web.id`). *(Terverifikasi pada sesi pengembangan saat ini).*
- [x] **AC-002 (Syntax Backend)**: `node -c backend/server.js` tervalidasi valid secara sintaks di CI workflow dan eksekusi pemeriksaan sebelumnya.
- [x] **AC-003 (Ketersediaan Endpoint & Service)**: Seluruh 43 endpoint di `backend/server.js` dan pemanggilannya di `my-app/src/services/*.js` terpetakan dan sesuai secara URL serta parameter.

### 13.2 Kriteria Fungsional yang Belum Diverifikasi Automated Test (`BELUM DIVERIFIKASI AUTOMATED TEST`)
- [ ] **AC-004 (Registrasi & Verifikasi KTP)**: Warga mendaftar dengan NIK 16 digit + foto profil + foto KTP (< 5 MB), status awal `pending`, login diblokir sebelum Admin menyetujui di `/admin/user/:id`, lalu login & pengajuan `/transaksi` berhasil setelah `verified`.
- [ ] **AC-005 (Kalkulator Setor & Target Bonus)**: Berat < 2 Kg ditolak; berat `>= target_bonus.min_berat` otomatis menambahkan `bonus` ke `totalharga` dan tampil pada Struk Digital (`/struk`).
- [ ] **AC-006 (Siklus Dispatch Kurir)**: Admin menugaskan kurir → status transaksi menjadi `Dijemput` dan kurir `bertugas`; kurir menyelesaikan seluruh tugas aktif → status transaksi `Selesai` dan kurir kembali `tersedia`. *(Catatan: Nominal di kartu kurir saat ini gagal tampil karena bug `total_harga` vs `totalharga`).*
- [ ] **AC-007 (Audit & Caching Tarif)**: Admin mengubah tarif di `/admin/harga` → cache Redis ter-invalidasi, harga baru langsung muncul di `GET /harga`, dan baris perubahan tercatat di `log_harga` serta dapat diunduh sebagai CSV.
- [ ] **AC-008 (Ubah Password)**: Warga, Admin, dan Kurir dapat mengganti password melalui `PUT /user/:id/password` dan login ulang memakai password baru.
