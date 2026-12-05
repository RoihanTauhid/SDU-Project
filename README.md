# SDU (Sistem Daur Ulang)

> Platform Digital Pengelolaan & Penjemputan Sampah Terpilah Berbasis Insentif Ekonomi.

---

## Ringkasan Proyek

**SDU (Sistem Daur Ulang)** adalah aplikasi web *full-stack* yang menghubungkan warga, petugas kurir, dan admin pengelola depo dalam satu sistem terpadu. Warga dapat mengajukan penjemputan sampah anorganik terpilah langsung dari rumah melalui titik GPS peta interaktif, memantau status penjemputan, serta menerima bukti struk penimbangan digital.

Aplikasi ini mendukung tiga peran pengguna (**Warga**, **Admin**, dan **Kurir**), dilengkapi verifikasi identitas KTP pendaftar oleh Admin, manajemen armada kurir, kalkulator tarif per 100 gram + insentif target bonus volume, serta pencatatan riwayat audit perubahan tarif.

---

## Fitur Utama

- **Portal Publik & Autentikasi**: Landing page informasi layanan dan statistik agregat, login multi-role (username atau nomor HP), serta registrasi warga formal (16 digit NIK, foto profil, dan foto KTP) dengan antrean verifikasi Admin.
- **Portal Warga (`user`)**:
  - Dashboard ringkasan saldo, tracking progres penjemputan aktif, grafik komposisi sampah (Chart.js), serta daftar tarif & panduan pilah.
  - Pengajuan setor sampah 5 langkah dengan penentuan titik koordinat GPS (Leaflet Map + Geolocation), estimasi nilai tukar + progress target bonus, jadwal jemput Pagi/Sore, dan unggah foto bukti.
  - Riwayat transaksi (filter status, pencarian, kategori, urut, tampilan tabel/kartu, pagination), arsip Struk Digital siap cetak (`window.print()`), serta kelola profil & ubah password.
- **Panel Operasional Admin (`admin`)**:
  - Dashboard KPI global, status alur penjemputan, daftar warga & transaksi terbaru, serta grafik bulanan dan komposisi komoditas.
  - Verifikasi identitas & foto KTP pendaftar warga (`pending` / `verified` / `rejected`).
  - Manajemen transaksi, penugasan kurir (dispatch), manajemen armada kurir CRUD + berkas dokumen, pengaturan master tarif & target bonus, serta audit log perubahan harga (ekspor CSV).
- **Portal Mobile Kurir (`kurir`)**: Daftar tugas aktif & selesai, toggle status operasional (`tersedia` / `bertugas`), rute navigasi Google Maps, pesan WhatsApp ke warga, konfirmasi penyelesaian tugas, dan ubah password.
- **Performa & Cache**: *In-memory caching* Redis untuk master tarif dan pengaturan target bonus dengan *fallback* otomatis ke MySQL.

---

## Tech Stack

| Kategori | Teknologi | Peran |
|---|---|---|
| **Frontend** | React 19, Vite 8, React Router 7 | Single Page Application (SPA) responsif desktop & mobile |
| **Peta & Grafik** | Leaflet (`react-leaflet`) & Chart.js | Penentuan titik jemput GPS & visualisasi data analitik |
| **Backend** | Node.js 20, Express 5, Multer | REST API (43 endpoint), logika bisnis, & unggah berkas media |
| **Database** | MySQL 8.0 (`mysql2`) | Penyimpanan data relasional (`user`, `kurir`, `transaksi`, `harga_sampah`, `log_harga`, `target_bonus`) |
| **Cache** | Redis | Caching query tarif & target bonus + cache invalidation |
| **Web Server & DevOps** | Nginx, Docker & Compose, GitHub Actions | Serving SPA produksi, kontainerisasi multi-layanan, & CI/CD |

---

## Struktur Direktori

```text
Project_SDU/
├── .agents/skills/frontend-design/   # Skill panduan desain frontend proyek
├── .github/workflows/ci.yml          # Pipeline CI/CD GitHub Actions
├── backend/
│   ├── uploads/                      # Direktori media (ktp, kurir, profil, transaksi)
│   ├── Dockerfile                    # Image produksi backend (Node 20 Alpine)
│   ├── package.json                  # Dependensi & script backend
│   └── server.js                     # Entry point REST API Express, MySQL pool, & Redis
├── docs/
│   ├── 01-PRD.md                     # Product Requirements Document
│   ├── 02-DATABASE-DESIGN-ERD.md     # Desain Database & Entity Relationship Diagram
│   └── 03-FRONTEND-BACKEND-ARCHITECTURE.md # Spesifikasi Arsitektur Frontend & Backend
├── my-app/
│   ├── public/favicon.svg            # Favicon SDU
│   ├── src/
│   │   ├── components/               # Navbar, MapPicker, ProfilComponent, Route Guards
│   │   ├── config/api.js             # Konfigurasi terpusat VITE_API_URL & URL media
│   │   ├── layouts/                  # UserLayout & AdminLayout
│   │   ├── pages/                    # Halaman Publik, Warga, Admin, & Kurir
│   │   ├── routes/AppRoutes.jsx      # Definisi routing aplikasi
│   │   └── services/                 # Layer HTTP client (Fetch API)
│   ├── Dockerfile                    # Multi-stage build React + Nginx Alpine
│   ├── nginx.conf                    # Konfigurasi Nginx SPA routing & cache aset
│   └── package.json                  # Dependensi & script frontend
├── docker-compose.yml                # Orkestrasi layanan (db, redis, backend, frontend)
├── sdu_db.sql                        # Dump skema & data awal MySQL 8.0
└── README.md                         # Dokumentasi utama proyek
```

---

## Dokumentasi Teknis Lengkap

Dokumentasi hasil *reverse engineering* tersedia di folder `docs/`:
- [Product Requirements Document (PRD)](./docs/01-PRD.md)
- [Database Design & ERD](./docs/02-DATABASE-DESIGN-ERD.md)
- [Frontend & Backend Architecture](./docs/03-FRONTEND-BACKEND-ARCHITECTURE.md)

---

## Instalasi & Menjalankan Aplikasi

### Prasyarat
- [Node.js](https://nodejs.org/) v20+ dan npm
- [MySQL](https://www.mysql.com/) v8.0 & [Redis](https://redis.io/) (opsional untuk mode lokal tanpa Docker), atau [Docker Desktop](https://www.docker.com/)

### 1. Clone Repository
```bash
git clone https://github.com/RoihanTauhid/SDU-Project.git
cd SDU-Project
```

### 2. Opsi A: Menjalankan dengan Docker Compose
Menjalankan MySQL `8.0`, Redis, Backend Express, dan Frontend Nginx sekaligus:
```bash
docker compose up -d --build
```
Akses layanan lokal:
- **Frontend**: `http://localhost:8080`
- **Backend API**: `http://localhost:5001`
- **MySQL Host Port**: `3307` (dipetakan ke port container `3306`, otomatis mengimpor `sdu_db.sql`)

### 3. Opsi B: Menjalankan Secara Lokal (Development)

**A. Setup Backend**
1. Masuk ke folder `backend/` dan pasang dependensi:
   ```bash
   cd backend
   npm install
   ```
2. Buat file `.env` di folder `backend/`:
   ```env
   PORT=5001
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=sdu_db
   REDIS_HOST=localhost
   REDIS_PORT=6379
   CORS_ORIGIN=http://localhost:5173
   ```
3. Buat database `sdu_db` di MySQL lokal lalu impor `sdu_db.sql`.
4. Jalankan server backend:
   ```bash
   npm run dev
   ```

**B. Setup Frontend**
1. Masuk ke folder `my-app/` dan pasang dependensi:
   ```bash
   cd my-app
   npm install
   ```
2. Pastikan file `my-app/.env` berisi URL backend lokal:
   ```env
   VITE_API_URL=http://localhost:5001/
   ```
3. Jalankan dev server Vite:
   ```bash
   npm run dev
   ```
4. Buka browser di `http://localhost:5173/`.

---

## Author

- **Roihan Tauhid**
  - GitHub: [@RoihanTauhid](https://github.com/RoihanTauhid)
  - Email: roihanntauhidd@gmail.com
