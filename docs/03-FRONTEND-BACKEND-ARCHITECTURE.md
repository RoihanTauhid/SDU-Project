# 03 — Frontend & Backend Architecture Specification

## Daftar Isi
1. [System Architecture Overview](#1-system-architecture-overview)
2. [Technology Stack](#2-technology-stack)
3. [Project Directory Structure](#3-project-directory-structure)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Backend Architecture](#5-backend-architecture)
6. [API Documentation](#6-api-documentation)
7. [Frontend and Backend Integration](#7-frontend-and-backend-integration)
8. [Authentication and Authorization](#8-authentication-and-authorization)
9. [File and Asset Management](#9-file-and-asset-management)
10. [Environment Configuration](#10-environment-configuration)
11. [Application Execution](#11-application-execution)
12. [Testing and Quality Assurance](#12-testing-and-quality-assurance)
13. [Deployment Architecture](#13-deployment-architecture)
14. [Technical Limitations and Recommendations](#14-technical-limitations-and-recommendations)

---

## 1. System Architecture Overview

Aplikasi **SDU (Sistem Daur Ulang)** menggunakan arsitektur **Client-Server Decoupled (SPA + REST API)**:

- **Frontend Architecture**: Single Page Application (SPA) berbasis **React 19** dan **Vite 8** di folder `my-app/`. Seluruh halaman dijalankan di browser menggunakan `react-router-dom`, mengelola state lokal via React Hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`), menyimpan sesi pengguna di `localStorage`, dan berkomunikasi ke backend melalui `fetch()` API. Di produksi, hasil build statis (`dist/`) disajikan oleh **Nginx Alpine**.
- **Backend Architecture**: Monolithic REST API server berbasis **Node.js** & **Express 5** pada satu file entry point utama (`backend/server.js`). Menyediakan 43 endpoint HTTP JSON, file upload via **Multer** ke penyimpanan disk lokal (`backend/uploads/`), serta endpoint statis `/uploads`.
- **Database & Cache Architecture**: Menggunakan **MySQL 8.0** (`mysql2` connection pool) sebagai penyimpanan persisten utama dan **Redis** (`redis` client) sebagai *in-memory cache layer* untuk data tarif & bonus dengan mekanisme *graceful fallback* ke MySQL apabila Redis tidak tersedia.
- **External Services**:
  - **OpenStreetMap Tile Server** (`https://{s}.tile.openstreetmap.org/...`) untuk peta interaktif Leaflet (`MapPicker.jsx`).
  - **Browser Geolocation API** (`navigator.geolocation`) untuk deteksi koordinat GPS pengguna.
  - **Google Maps Web URL** (`https://www.google.com/maps/...`) untuk navigasi rute kurir/admin.
  - **WhatsApp Web/App Deep Link** (`https://wa.me/...`) untuk komunikasi langsung antar warga, kurir, dan admin.

```mermaid
flowchart LR
    Client["Browser / Mobile Web (React 19 SPA)"]
    Nginx["Nginx Alpine (Static SPA Server)"]
    API["Express.js REST API (backend/server.js :5001)"]
    Redis["Redis Cache (harga_sampah & target_bonus)"]
    MySQL["MySQL 8.0 (Database sdu_db)"]
    Disk["Local Disk Storage (backend/uploads/)"]
    Ext["External Services (OSM Tiles, Google Maps, WhatsApp)"]

    Client -- "HTTPS / HTTP Request" --> Nginx
    Client -- "REST API (fetch JSON / FormData)" --> API
    Client -- "GET /uploads/*" --> API
    Client -- "Tiles / Deep Links" --> Ext
    API -- "Read/Write Pool" --> MySQL
    API -- "Get/Set/Del Cache" --> Redis
    API -- "Multer Read/Write" --> Disk
```

---

## 2. Technology Stack

Seluruh teknologi dan versi di bawah ini diverifikasi dari `my-app/package.json`, `backend/package.json`, `docker-compose.yml`, `backend/Dockerfile`, `my-app/Dockerfile`, dan `.github/workflows/ci.yml`:

| Layer | Technology | Version (Manifest) | Purpose |
|---|---|---|---|
| **Runtime** | Node.js | `20` (Docker `node:20-alpine`, CI `node-version: 20`) | Runtime backend & build environment frontend |
| **Frontend Framework** | React & React DOM | `^19.2.6` | UI library SPA berbasis komponen fungsional |
| **Frontend Build Tool** | Vite (`@vitejs/plugin-react`) | `^8.0.12` (`^6.0.1`) | Dev server HMR & production bundler |
| **React Compiler / Babel** | `babel-plugin-react-compiler` + `@rolldown/plugin-babel` | `^1.0.0` / `^0.2.3` | Optimasi kompilasi React saat build |
| **Routing (Frontend)** | `react-router-dom` | `^7.16.0` | Client-side routing (`BrowserRouter`, `Routes`, `Route`, `Outlet`) |
| **Visualisasi Grafik** | `chart.js` + `react-chartjs-2` | `^4.5.1` / `^5.3.1` | Bar chart transaksi bulanan & Doughnut chart komposisi sampah |
| **Peta Digital (GIS)** | `leaflet` + `react-leaflet` | `^1.9.4` / `^5.0.0` | Peta interaktif pin lokasi GPS penjemputan |
| **Ikon UI** | FontAwesome (`@fortawesome/react-fontawesome`, solid & brands) | `^3.3.1` / `^7.2.0` | Ikon antarmuka dan logo WhatsApp |
| **Linting (Frontend)** | ESLint + `eslint-plugin-react-hooks` + `react-refresh` | `^10.3.0` | Static code linting (`npm run lint`) |
| **Backend Framework** | Express.js | `^5.2.1` | RESTful API routing & HTTP middleware |
| **Database Driver** | `mysql2` | `^3.22.6` | Koneksi & parameterized SQL pool ke MySQL |
| **Database Engine** | MySQL | `8.0` (`8.0.46` di `sdu_db.sql`, `mysql:8.0` di Compose) | Relational database utama (`sdu_db`) |
| **Cache Engine** | `redis` (Node client) / `redis:alpine` | `^6.3.1` | Caching data master tarif & target bonus |
| **File Upload** | `multer` | `^2.2.0` | Parsing `multipart/form-data` & penyimpanan foto ke disk |
| **CORS & Config** | `cors`, `dotenv` | `^2.8.6`, `^17.4.2` | Pengaturan Cross-Origin Resource Sharing & pembacaan `.env` |
| **Dev Watcher (Backend)** | `nodemon` | `^3.1.14` | Auto-reload server saat development |
| **Web Server (Produksi)** | Nginx (`nginx:alpine`) | Alpine latest | Menyajikan static SPA React + fallback SPA routing |
| **Container & CI/CD** | Docker, Docker Compose, GitHub Actions | - | Kontainerisasi layanan & otomasi CI/CD |

---

## 3. Project Directory Structure

Struktur aktual repository (tanpa `node_modules/`, `.git/`, dan `dist/`):

```text
Project_SDU/
├── .github/
│   └── workflows/
│       └── ci.yml                       # Pipeline CI/CD (build frontend, syntax check backend, SSH deploy)
├── backend/
│   ├── uploads/                         # Direktori penyimpanan file upload (dilayani via /uploads)
│   │   ├── ktp/                         # Foto KTP pendaftar warga
│   │   ├── kurir/                       # Foto pasfoto kurir, KTP kurir, & kendaraan
│   │   ├── profil/                      # Foto profil warga & admin
│   │   └── transaksi/                   # Foto bukti sampah setoran warga
│   ├── .dockerignore
│   ├── .env                             # Environment variables backend lokal (tidak untuk publikasi)
│   ├── Dockerfile                       # Image Node 20 Alpine untuk produksi backend
│   ├── ca.pem                           # Sertifikat CA (tersedia di repo, tidak direferensikan server.js)
│   ├── package.json                     # Manifest dependensi & script backend
│   ├── package-lock.json
│   ├── server.js                        # ENTRY POINT UTAMA: koneksi DB/Redis, middleware, 43 API routes
│   └── serverPostgreSQL.js              # LEGACY/TIDAK TERPAKAI: eksperimen awal PostgreSQL (pg tdk terpasang)
├── docs/                                # Dokumentasi teknis (dihasilkan pada tahap ini)
│   ├── 01-PRD.md
│   ├── 02-DATABASE-DESIGN-ERD.md
│   └── 03-FRONTEND-BACKEND-ARCHITECTURE.md
├── my-app/
│   ├── public/                          # Aset statis publik (favicon.svg, icons.svg)
│   ├── src/
│   │   ├── assets/                      # Gambar lokal (Logo.png, DashboardIMG.png, Ellipse 395.png, dll.)
│   │   ├── components/                  # Komponen global & route guards
│   │   │   ├── style/                   # CSS Navbar & ProfilComponent
│   │   │   ├── AdminRoute.jsx           # Route guard khusus role 'admin'
│   │   │   ├── KurirRoute.jsx           # Route guard khusus role 'kurir'
│   │   │   ├── ProtectedRoute.jsx       # Route guard khusus role 'user' (verified)
│   │   │   ├── MapPicker.jsx            # Komponen peta Leaflet + GPS Geolocation
│   │   │   ├── Navbar.jsx               # Header navigasi publik & warga (desktop + mobile drawer)
│   │   │   └── ProfilComponent.jsx      # Form edit profil + form ubah password (dipakai warga & admin)
│   │   ├── config/
│   │   │   └── api.js                   # Konfigurasi terpusat API_URL & helper getUploadUrl()
│   │   ├── layouts/
│   │   │   ├── style/AdminLayout.css
│   │   │   ├── AdminLayout.jsx          # Kerangka panel admin (Sidebar + Topbar + Page Header)
│   │   │   └── UserLayout.jsx           # Layout wrapper Navbar + Outlet (/ dan /dashboard)
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── components/          # Sub-komponen Admin (AdminSidebars, CardGrafik, CardHarga, dll.)
│   │   │   │   ├── style/               # CSS masing-masing halaman admin
│   │   │   │   ├── AdminDashboard.jsx   # Ringkasan KPI, pipeline status, list terbaru, grafik
│   │   │   │   ├── AdminHarga.jsx       # Master tarif, target bonus, audit log harga + CSV export
│   │   │   │   ├── AdminKurir.jsx       # Manajemen armada & akun kurir
│   │   │   │   ├── AdminProfil.jsx      # Wrapper AdminLayout + ProfilComponent
│   │   │   │   ├── AdminTransaksi.jsx   # Kelola status transaksi & modal penugasan kurir
│   │   │   │   ├── AdminUser.jsx        # Direktori & filter antrean verifikasi warga
│   │   │   │   └── AdminUserDetail.jsx  # Detail warga, verifikasi KTP + lightbox, histori transaksi
│   │   │   ├── components/              # Komponen warga lama (CardsDashboard.jsx, TransaksiTerbaru.jsx — unused)
│   │   │   ├── kurir/
│   │   │   │   ├── style/KurirDashboard.css
│   │   │   │   └── KurirDashboard.jsx   # Portal mobile kurir (tugas aktif, Maps, WA, selesai, ubah password)
│   │   │   ├── style/                   # CSS halaman publik & warga
│   │   │   ├── Dashboard.jsx            # Dashboard warga (tracking banner, KPI carousel, quick grid, chart)
│   │   │   ├── LandingPage.jsx          # Halaman utama publik
│   │   │   ├── Login.jsx                # Login multi-role
│   │   │   ├── Profil.jsx               # Halaman profil warga
│   │   │   ├── Register.jsx             # Registrasi warga + upload profil & KTP
│   │   │   ├── Riwayat.jsx              # Riwayat transaksi warga (filter, sort, pagination, slip, detail)
│   │   │   ├── Struk.jsx                # Arsip & cetak struk digital warga
│   │   │   └── Transaksi.jsx            # Pengajuan setor sampah 5 langkah
│   │   ├── routes/
│   │   │   └── AppRoutes.jsx            # Definisi seluruh rute aplikasi
│   │   ├── services/                    # Layer HTTP client (Fetch API)
│   │   │   ├── authService.js
│   │   │   ├── hargaServices.js
│   │   │   ├── kurirService.js
│   │   │   ├── transaksiService.js
│   │   │   └── userService.js
│   │   ├── App.jsx                      # Root component memanggil AppRoutes
│   │   ├── index.css                    # Global reset, font Plus Jakarta Sans & styling dasar
│   │   └── main.jsx                     # Entry point ReactDOM + BrowserRouter
│   ├── .dockerignore
│   ├── .env                             # Env frontend lokal
│   ├── .env.example                     # Contoh konfigurasi VITE_API_URL
│   ├── .env.production                  # Env build produksi (VITE_API_URL=https://api.sdu-project.web.id/)
│   ├── Dockerfile                       # Multi-stage build (Node 20 builder -> Nginx Alpine)
│   ├── eslint.config.js
│   ├── index.html
│   ├── nginx.conf                       # Konfigurasi Nginx SPA fallback & static cache
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml                   # Orkestrasi lokal 4 service (db, redis, backend, frontend)
├── README.md                            # Dokumentasi ringkas proyek
└── sdu_db.sql                           # Dump struktur & seed awal MySQL 8.0.46
```

---

## 4. Frontend Architecture

### 4.1 Routing & Navigation (`AppRoutes.jsx`)
| Path | Component | Guard | Layout |
|---|---|---|---|
| `/` | `LandingPage` | Publik | `UserLayout` (`Navbar` + `Outlet`) |
| `/login` | `Login` | Publik *(auto-redirect jika sudah login)* | Standalone |
| `/admin/login` | `Login` | Publik | Standalone |
| `/register` | `Register` | Publik | Standalone |
| `/dashboard` | `Dashboard` | `ProtectedRoute` (`role === 'user'` & `verified`) | `UserLayout` (`Navbar` + `Outlet`) |
| `/transaksi` | `Transaksi` | `ProtectedRoute` | Standalone + `<Navbar />` |
| `/riwayat` | `Riwayat` | `ProtectedRoute` | Standalone + `<Navbar />` |
| `/profil` | `Profil` | `ProtectedRoute` | Standalone + `<Navbar />` |
| `/struk` | `Struk` | `ProtectedRoute` | Standalone + `<Navbar />` |
| `/admin/dashboard` | `AdminDashboard` | `AdminRoute` (`role === 'admin'`) | `AdminLayout` |
| `/admin/transaksi` | `AdminTransaksi` | `AdminRoute` | `AdminLayout` |
| `/admin/user` | `AdminUser` | `AdminRoute` | `AdminLayout` |
| `/admin/user/:id` | `AdminUserDetail` | `AdminRoute` | `AdminLayout` |
| `/admin/harga` | `AdminHarga` | `AdminRoute` | `AdminLayout` |
| `/admin/kurir` | `AdminKurir` | `AdminRoute` | `AdminLayout` |
| `/admin/profil` | `AdminProfil` | `AdminRoute` | `AdminLayout` |
| `/kurir/dashboard` | `KurirDashboard` | `KurirRoute` (`role === 'kurir'`) | Standalone mobile header |

### 4.2 State Management & Data Fetching
- Tidak menggunakan Redux/Zustand/React Query. State dikelola secara lokal per halaman/komponen menggunakan `useState`, `useEffect`, `useMemo`, `useCallback`, dan `useRef`.
- State autentikasi disimpan di `localStorage` dengan key `"user"` (JSON string objek pengguna hasil response `POST /login` yang diperbarui sebagian saat edit profil).
- Pemanggilan API sebagian besar dilakukan melalui modul di `my-app/src/services/`, meskipun dua komponen admin (`AdminSidebars.jsx` dan `CardHarga.jsx`) memanggil `fetch(`${API_URL}...`)` secara langsung tanpa melalui folder `services/`.

### 4.3 Form Handling, Validasi & Error Handling
- Seluruh form ditangani secara *controlled components* via `onChange` dan `onSubmit` HTML `<form>`.
- Validasi sisi client: regex NIK 16 digit & username, panjang password minimal 6 karakter, batas ukuran file gambar 5 MB di `Register.jsx`, batas berat minimal `2 Kg` & validasi koordinat peta + foto di `Transaksi.jsx`.
- Penanganan error menggunakan `try/catch` dengan state banner pesan error inline (`alertBox`, `errorMsg`, `pwError`, `formError`) serta `window.alert()` pada beberapa aksi form/modal.

### 4.4 Styling & Responsiveness
- Menggunakan **Pure CSS modular per halaman/komponen** (tidak memakai Tailwind CSS atau Bootstrap).
- Prefix penamaan class konsisten `sdu-*` untuk menghindari bentrokan CSS.
- Media queries mencakup viewport desktop/tablet (`1200px`, `1100px`, `1024px`, `960px`, `900px`) hingga Android/mobile (`768px`, `640px`, `600px`, `560px`, `480px`, `440px`, `400px`, `375px`, `360px`), plus `@media print` di `Struk.css` dan `Riwayat.css`.

### 4.5 Komponen Tidak Terpakai (Dead/Legacy Components)
Ditemukan beberapa file komponen yang tidak diimpor oleh route/halaman aktif:
- `my-app/src/pages/components/CardsDashboard.jsx` & `TransaksiTerbaru.jsx`
- `my-app/src/pages/admin/components/CardManageUser.jsx`, `TransactionCard.jsx`, `MapsButton.jsx`, `WaButton.jsx`

---

## 5. Backend Architecture

### 5.1 Pola Arsitektur
- Backend bersifat **Single-File Monolithic Express Server** pada [backend/server.js](file:///Users/roii/Documents/1-Percodingan/1-Project/Project_SDU/backend/server.js) (1.790 baris). Tidak menggunakan pemisahan folder `controllers/`, `services/`, `repositories/`, atau `models/`; seluruh konfigurasi database pool, inisialisasi Redis, middleware, konfigurasi Multer, startup DDL, dan 43 route handler berada di satu file.

### 5.2 Middleware & Siklus Request
1. **CORS (`cors`)**: Membaca daftar origin dari `process.env.CORS_ORIGIN` (dipisah koma). Jika `CORS_ORIGIN` kosong, `*`, atau request tidak membawa header `Origin`, akses diizinkan.
2. **Body Parser**: `app.use(express.json())` untuk JSON request body.
3. **Static Files**: `app.use("/uploads", express.static("uploads"))` untuk melayani foto dari disk.
4. **Multer Upload Middleware** (per-route):
   - `upload` → folder `uploads/transaksi` (tanpa `limits`/`fileFilter`).
   - `uploadProfil` → folder `uploads/profil` (tanpa `limits`/`fileFilter`).
   - `uploadRegister` → `foto_ktp` ke `uploads/ktp`, `foto_profil` ke `uploads/profil` (limit 5 MB, filter `jpeg|jpg|png|webp`).
   - `uploadKurir` → semua foto kurir ke `uploads/kurir` (limit 5 MB, filter `jpeg|jpg|png|webp`).

### 5.3 Database & Cache Connection
- **MySQL**: `mysql.createPool` dengan `connectionLimit: 10`, menjalankan *startup check* (`db.getConnection`) serta migrasi idempotent untuk tabel `target_bonus`, `kurir`, kolom `transaksi.bonus`, `transaksi.kurir_id`, dan `user.role`.
- **Redis**: `createClient` mendukung `REDIS_URL` atau kombinasi `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_DB`. Dibungkus helper `getCache`, `setCache`, dan `delCache` yang tidak melempar exception jika Redis mati.

### 5.4 Error Handling
- Tidak terdapat *global Express error-handling middleware* (`app.use((err, req, res, next) => ...)`).
- Setiap handler menangani error callback SQL secara lokal dan mengembalikan HTTP status `400`, `401`, `403`, `404`, `409`, `500`, atau `503` dalam format `{ message: "..." }`.

---

## 6. API Documentation

Seluruh **43 endpoint aktual** ditemukan di `backend/server.js`. **Semua endpoint saat ini tidak memerlukan header Authorization/Token di backend** (`Auth: Tidak ada di server`).

### 6.1 Health & Publik

| Method | Endpoint | Description | Authentication | Handler (`server.js`) |
|---|---|---|---|---|
| `GET` | `/` | Status service & koneksi Redis | Tidak ada | Line 296 |
| `GET` | `/health` | Healthcheck query `SELECT 1` ke MySQL & status Redis (`200` / `503`) | Tidak ada | Line 304 |
| `GET` | `/statistik-landing-page` | Agregat `totalTransaksi`, `totalBerat`, `totalPengguna` (`verified`), `totalKategori` (`5`) | Tidak ada | Line 1764 |

### 6.2 Autentikasi, Profil & Upload Media

| Method | Endpoint | Description | Authentication | Handler (`server.js`) |
|---|---|---|---|---|
| `POST` | `/register` | Registrasi warga baru (`multipart/form-data`: data formal + `foto_profil` + `foto_ktp`) | Tidak ada | Line 490 |
| `POST` | `/login` | Login via `identifier`/`username`/`no_hp` + `password`; cek status verifikasi & status kurir | Tidak ada | Line 635 |
| `GET` | `/user/:id` | Ambil detail profil user (tanpa password) | Tidak ada *(Client Protected)* | Line 1623 |
| `PUT` | `/user/:id` | Update `nama`, `no_hp`, `alamat`, `foto_profil` | Tidak ada *(Client Protected)* | Line 1655 |
| `PUT` | `/user/:id/password` | Ubah password setelah memvalidasi `currentPassword` | Tidak ada *(Client Protected)* | Line 1685 |
| `POST` | `/upload-profil` | Upload 1 foto profil (`field: "foto"`) ke `uploads/profil/` | Tidak ada | Line 1752 |
| `POST` | `/upload-foto` | Upload 1 foto sampah (`field: "foto"`) ke `uploads/transaksi/` | Tidak ada | Line 321 |

### 6.3 Transaksi, Dashboard & Master Harga (Warga / Umum)

| Method | Endpoint | Description | Authentication | Handler (`server.js`) |
|---|---|---|---|---|
| `GET` | `/transaksi` | Ambil semua data mentah tabel `transaksi` | Tidak ada | Line 334 |
| `GET` | `/transaksi/user/:userId` | Ambil riwayat transaksi warga + `LEFT JOIN kurir` | Tidak ada *(Client Protected)* | Line 350 |
| `POST` | `/transaksi` | Buat pengajuan setoran baru (validasi `status_verifikasi === 'verified'`) | Tidak ada *(Client Protected)* | Line 380 |
| `GET` | `/dashboard` | Agregat global seluruh transaksi | Tidak ada | Line 453 |
| `GET` | `/dashboard/user/:userId` | Agregat `totalTransaksi`, `totalBerat`, `totalPendapatan` milik user | Tidak ada *(Client Protected)* | Line 467 |
| `GET` | `/harga` | Ambil daftar tarif sampah (Redis cached 3600s) | Tidak ada | Line 1324 |
| `PUT` | `/harga/:id` | Update tarif sederhana + invalidasi Redis cache *(legacy route, tanpa log)* | Tidak ada | Line 1346 |
| `GET` | `/target-bonus` | Ambil konfigurasi `target_bonus` id=1 (Redis cached 3600s) | Tidak ada | Line 1280 |

### 6.4 Portal Kurir

| Method | Endpoint | Description | Authentication | Handler (`server.js`) |
|---|---|---|---|---|
| `GET` | `/kurir/profil/:userId` | Ambil profil kurir + agregat `active_tasks`, `completed_tasks`, `total_berat_selesai` | Tidak ada *(Client KurirRoute)* | Line 1063 |
| `GET` | `/kurir/tugas/:kurirId` | Ambil daftar order milik kurir + info warga, diurutkan status aktif dahulu | Tidak ada *(Client KurirRoute)* | Line 1086 |
| `PUT` | `/kurir/transaksi/:id/status` | Update status transaksi (`Diproses`/`Dijemput`/`Selesai`) & reset status kurir ke `tersedia` bila tugas aktif = 0 | Tidak ada *(Client KurirRoute)* | Line 1115 |

### 6.5 Panel Admin

| Method | Endpoint | Description | Authentication | Handler (`server.js`) |
|---|---|---|---|---|
| `GET` | `/admin/dashboard` | KPI admin (`totalUser`, `pendingVerifikasi`, `totalTransaksi`, `totalBerat`, `totalPendapatan`) | Tidak ada *(Client AdminRoute)* | Line 1148 |
| `GET` | `/admin/status-transaksi` | Jumlah transaksi per status (`GROUP BY status`) | Tidak ada *(Client AdminRoute)* | Line 1172 |
| `GET` | `/admin/transaksi-terbaru` | 5 transaksi terbaru `JOIN user` | Tidak ada *(Client AdminRoute)* | Line 1194 |
| `GET` | `/admin/user-terbaru` | 5 akun warga terbaru prioritas `pending` | Tidak ada *(Client AdminRoute)* | Line 1209 |
| `GET` | `/admin/grafik-transaksi` | Agregat jumlah transaksi per bulan (`MONTH(created_at)`) | Tidak ada *(Client AdminRoute)* | Line 1231 |
| `GET` | `/admin/grafik-kategori` | Agregat jumlah transaksi per kategori (`GROUP BY kategori`) | Tidak ada *(Client AdminRoute)* | Line 1254 |
| `GET` | `/admin/transaksi/` | Seluruh transaksi + `JOIN user` + `LEFT JOIN kurir` | Tidak ada *(Client AdminRoute)* | Line 712 |
| `PUT` | `/admin/transaksi/:id` | Update status transaksi & sinkronkan status beban kurir | Tidak ada *(Client AdminRoute)* | Line 742 |
| `PUT` | `/admin/transaksi/:id/tugaskan-kurir` | Tetapkan/ganti `kurir_id` + status transaksi & set kurir `bertugas` | Tidak ada *(Client AdminRoute)* | Line 1033 |
| `GET` | `/admin/kurir` | Daftar seluruh kurir + `username` + hitung `active_tasks` & `completed_tasks` | Tidak ada *(Client AdminRoute)* | Line 786 |
| `POST` | `/admin/kurir` | Buat akun login `user` (`kurir`) + profil `kurir` + upload 3 berkas | Tidak ada *(Client AdminRoute)* | Line 807 |
| `PUT` | `/admin/kurir/:id` | Update profil/armada/berkas kurir & sinkronkan tabel `user` | Tidak ada *(Client AdminRoute)* | Line 909 |
| `PUT` | `/admin/kurir/:id/status` | Ubah status kurir (`tersedia`/`bertugas`/`nonaktif`) | Tidak ada *(Client AdminRoute)* | Line 995 |
| `DELETE` | `/admin/kurir/:id` | Lepas `transaksi.kurir_id` ke NULL, hapus akun `user` & `kurir` | Tidak ada *(Client AdminRoute)* | Line 1013 |
| `GET` | `/admin/harga` | Daftar tarif master diurutkan `id ASC` (langsung MySQL) | Tidak ada *(Client AdminRoute)* | Line 1370 |
| `GET` | `/admin/harga/logs` | Daftar audit perubahan tarif (`log_harga`) | Tidak ada *(Client AdminRoute)* | Line 1386 |
| `POST` | `/admin/harga` | Tambah kategori tarif baru + invalidasi cache Redis | Tidak ada *(Client AdminRoute)* | Line 1401 |
| `PUT` | `/admin/harga/:id` | Update tarif, invalidasi cache Redis, & catat `log_harga` | Tidak ada *(Client AdminRoute)* | Line 1429 |
| `PUT` | `/admin/target-bonus` | Update `target_bonus` id=1 & invalidasi cache Redis | Tidak ada *(Client AdminRoute)* | Line 1299 |
| `GET` | `/admin/user` | Daftar warga + agregat transaksi (`LEFT JOIN transaksi`) | Tidak ada *(Client AdminRoute)* | Line 1484 |
| `GET` | `/admin/user/:id` | Detail warga + agregat + daftar transaksi milik warga | Tidak ada *(Client AdminRoute)* | Line 1521 |
| `PUT` | `/admin/user/:id/verifikasi` | Ubah `status_verifikasi` (`verified`/`rejected`/`pending`) & `catatan_verifikasi` | Tidak ada *(Client AdminRoute)* | Line 1579 |

### 6.6 Contoh Request & Response Endpoint Utama
1. **`POST /login`**
   - Request JSON: `{ "identifier": "roihan", "password": "***" }`
   - Response `200`: `{ "message": "Login Berhasil", "user": { "id": 17, "nama": "...", "role": "user", "status_verifikasi": "verified", ... } }` (jika kurir, ditambah `kurir_id` dan objek `kurir`).
   - Response `403` (belum verifikasi): `{ "status_verifikasi": "pending", "message": "..." }`.
2. **`POST /transaksi`**
   - Request JSON: `{ "user_id": 17, "kategori": "kardus", "keterangan": "... [Waktu: Pagi Hari 09.00-12.00 WIB]", "berat": 20000, "lokasi": "...", "latitude": -6.25, "longitude": 106.86, "harga100gr": 250, "totalharga": 55000, "bonus": 5000, "foto": "1794...-405.jpeg" }`
   - Response `200`: `{ "message": "Transaksi berhasil disimpan" }`.

---

## 7. Frontend and Backend Integration

- **Base URL**: Dikonfigurasi di [my-app/src/config/api.js](file:///Users/roii/Documents/1-Percodingan/1-Project/Project_SDU/my-app/src/config/api.js): membaca `import.meta.env.VITE_API_URL` dengan fallback `"http://localhost:5001/"` dan memastikan trailing slash `/`.
- **HTTP Client**: Native browser `fetch()` API tanpa Axios.
- **Pemetaan Service Modules**:
  - `authService.js`: `POST /login`, `POST /register`
  - `transaksiService.js`: `GET /admin/transaksi`, `PUT /admin/transaksi/:id`, `GET /admin/dashboard`, `GET /admin/status-transaksi`, `GET /admin/transaksi-terbaru`, `GET /admin/user-terbaru`, `GET /admin/grafik-transaksi`, `GET /admin/grafik-kategori`, `POST /transaksi`, `POST /upload-foto`, `GET /transaksi/user/:id`, `GET /dashboard/user/:id`, `GET /statistik-landing-page`
  - `hargaServices.js`: `GET /harga`, `GET /admin/harga`, `GET /admin/harga/logs`, `POST /admin/harga`, `GET /target-bonus`, `PUT /admin/target-bonus` *(Catatan: `PUT /admin/harga/:id` dipanggil langsung di `CardHarga.jsx`)*
  - `kurirService.js`: `GET/POST/PUT/DELETE /admin/kurir*`, `PUT /admin/transaksi/:id/tugaskan-kurir`, `GET /kurir/profil/:userId`, `GET /kurir/tugas/:kurirId`, `PUT /kurir/transaksi/:id/status`
  - `userService.js`: `GET /user/:id`, `POST /upload-profil`, `PUT /user/:id`, `PUT /user/:id/password`, `GET /admin/user`, `GET /admin/user/:id`, `PUT /admin/user/:id/verifikasi`

```mermaid
sequenceDiagram
    participant W as Warga Browser (Transaksi.jsx)
    participant API as Express REST API (server.js)
    participant FS as Disk (uploads/transaksi)
    participant DB as MySQL (sdu_db)

    W->>API: POST /upload-foto (FormData: foto)
    API->>FS: Simpan file via Multer
    API-->>W: 200 OK { filename }
    W->>API: POST /transaksi (JSON payload + filename + totalharga + bonus)
    API->>DB: SELECT role, status_verifikasi FROM user WHERE id = ?
    DB-->>API: status_verifikasi = 'verified'
    API->>DB: INSERT INTO transaksi (...) VALUES (...)
    DB-->>API: OK
    API-->>W: 200 OK { message: "Transaksi berhasil disimpan" }
```

---

## 8. Authentication and Authorization

- **Login & Register**: Berbasis kredensial di tabel `user` (`username` atau `no_hp` + `password`).
- **Session Handling**: Tidak menggunakan JWT, `express-session`, atau HTTP-only cookie. Setelah login sukses, frontend menyimpan objek `user` ke `localStorage.setItem("user", JSON.stringify(data.user))`.
- **Password Hashing**: **NOT IMPLEMENTED**. Password disimpan dan dibandingkan sebagai plaintext di seluruh endpoint (`/register`, `/login`, `/admin/kurir`, `/user/:id/password`).
- **Role-Based Access Control (Client-Side Only)**:
  - `ProtectedRoute.jsx`: Memastikan `user` ada di `localStorage`, `user.role === "user"`, dan `status_verifikasi === "verified"`. *(Catatan bug: jika `role !== "user"`, termasuk `"kurir"`, ia me-redirect ke `/admin/dashboard` yang dijaga `AdminRoute`)*.
  - `AdminRoute.jsx`: Memastikan `user.role === "admin"`, selain itu redirect ke `/dashboard` (atau `/login` jika belum login).
  - `KurirRoute.jsx`: Memastikan `user.role === "kurir"`, selain itu redirect ke `/admin/dashboard` (jika admin) atau `/dashboard` (jika user).
- **Ownership & Middleware Server-Side**: **NOT IMPLEMENTED**. Backend hanya memeriksa `status_verifikasi === 'verified'` saat `POST /transaksi`, tidak memvalidasi siapa pemanggil endpoint.

---

## 9. File and Asset Management

- **Lokasi Penyimpanan Disk**: `backend/uploads/` yang dibagi menjadi 4 subdirektori: `transaksi/`, `profil/`, `ktp/`, `kurir/` (otomatis dibuat via `fs.mkdirSync(..., { recursive: true })` saat server start dan di `backend/Dockerfile`). Pada Docker Compose, folder `./backend/uploads` di-mount ke `/app/uploads`.
- **Penamaan File**: `Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname)`.
- **Validasi Upload**:
  - `uploadRegister` (`/register`) dan `uploadKurir` (`/admin/kurir*`): Maksimal **5 MB**, format `jpeg`, `jpg`, `png`, `webp`. Jika `/register` gagal setelah upload, file langsung dihapus via `cleanupFiles()` (`fs.unlinkSync`).
  - `upload` (`/upload-foto`) dan `uploadProfil` (`/upload-profil`): **Tidak memiliki validasi tipe file maupun batas ukuran file** di Multer.
- **Akses Download/Preview**: Seluruh folder `backend/uploads/` disajikan secara publik lewat `app.use("/uploads", express.static("uploads"))` tanpa kontrol akses. Frontend membangun URL gambar lewat `getUploadUrl(folder, filename)` di `my-app/src/config/api.js`.
- **Penghapusan File**: Belum ada penghapusan file lama di disk ketika user mengganti foto profil, mengubah foto kurir, atau menghapus kurir.

---

## 10. Environment Configuration

*(Hanya nama variabel dan kegunaan yang dicantumkan; tidak ada nilai kredensial/secret yang ditampilkan).*

### Backend (`backend/.env` & `backend/server.js` / `docker-compose.yml`)
| Variable Name | Purpose | Default / Fallback di Kode |
|---|---|---|
| `PORT` | Port HTTP server Express | `5001` |
| `DB_HOST` | Hostname server MySQL | `"localhost"` |
| `DB_PORT` | Port server MySQL | `3306` |
| `DB_USER` | Username koneksi MySQL | `"root"` |
| `DB_PASSWORD` | Password koneksi MySQL | `""` |
| `DB_NAME` | Nama database MySQL | `"sdu_db"` |
| `REDIS_URL` | Connection URL lengkap Redis (diprioritaskan jika ada) | - |
| `REDIS_HOST` | Hostname server Redis (jika `REDIS_URL` tidak diset) | `"localhost"` |
| `REDIS_PORT` | Port server Redis | `6379` |
| `REDIS_PASSWORD` | Password autentikasi Redis | - |
| `REDIS_DB` | Indeks database Redis (misal DB terpisah pada shared Redis) | Default Redis |
| `CORS_ORIGIN` | Daftar origin frontend yang diizinkan, dipisah koma | `[]` (izinkan semua jika kosong) |

### Frontend (`my-app/.env`, `my-app/.env.example`, `my-app/.env.production`)
| Variable Name | Purpose | Catatan |
|---|---|---|
| `VITE_API_URL` | Base URL backend REST API yang ditanam saat Vite build/dev | Fallback `"http://localhost:5001/"`; di `.env.production` & `my-app/Dockerfile` diset ke `https://api.sdu-project.web.id/` |

---

## 11. Application Execution

### 11.1 Mode Docker Compose (Seluruh Stack)
Dari root repository (`Project_SDU/`):
```bash
docker compose up -d --build
```
Layanan yang berjalan sesuai `docker-compose.yml`:
- MySQL `8.0`: container port `3306` dipetakan ke host port `3307`, otomatis mengimpor `sdu_db.sql`.
- Redis `alpine`: port `6379`.
- Backend Express: port `5001`.
- Frontend Nginx: port `8080` (di-build dengan `VITE_API_URL=http://localhost:5001/`).

### 11.2 Mode Development Lokal (Manual)
1. **Database**: Jalankan server MySQL 8.0 lokal, buat database `sdu_db`, lalu impor `sdu_db.sql`. (Opsional jalankan Redis di port `6379`).
2. **Backend**:
   ```bash
   cd backend
   npm install
   # Atur backend/.env (PORT, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME)
   npm run dev        # Menjalankan nodemon server.js (atau npm start untuk node server.js)
   ```
3. **Frontend**:
   ```bash
   cd my-app
   npm install
   # Atur my-app/.env dengan VITE_API_URL=http://localhost:5001/
   npm run dev        # Menjalankan Vite dev server (default http://localhost:5173/)
   ```
   Untuk build produksi: `npm run build` (output di `my-app/dist/`).

---

## 12. Testing and Quality Assurance

- **Unit / Integration / E2E Tests**: **NOT IMPLEMENTED**.
  - Pada `backend/package.json`, script `"test"` masih bawaan npm (`echo "Error: no test specified" && exit 1`).
  - Pada `my-app/package.json`, tidak terdapat test runner (`vitest`, `jest`, `cypress`, atau `playwright`).
- **Automated Checks (CI — `.github/workflows/ci.yml`)**:
  - Job `frontend-check`: Menjalankan `npm install` dan `npm run build` di `my-app/` pada setiap `push` / `pull_request` ke branch `main`. *(Script `npm run lint` tersedia di `my-app/package.json` dengan `eslint.config.js`, namun tidak dipanggil dalam `ci.yml`).*
  - Job `backend-check`: Menjalankan `npm install` dan validasi sintaks `node -c server.js` di `backend/`.

---

## 13. Deployment Architecture

Berdasarkan file konfigurasi yang ditemukan di repository:
- **Containerization**:
  - `backend/Dockerfile`: Image `node:20-alpine`, `npm ci --omit=dev`, membuat folder `uploads/*`, expose port `5001`, menjalankan `node server.js`.
  - `my-app/Dockerfile`: Multi-stage build `node:20-alpine` (`ARG VITE_API_URL=https://api.sdu-project.web.id/`, `NODE_OPTIONS="--max-old-space-size=1024"`, `npm run build`) lalu menyalin `dist/` ke `nginx:alpine` dengan `my-app/nginx.conf` (expose port `80`).
- **Hosting & Build Config (`my-app/Dockerfile` & `my-app/.env.production`)**:
  - Komentar pada `my-app/Dockerfile` line 11 (`# Terima URL API saat build time (Coolify Build Variable)`) menunjukkan adanya konfigurasi deployment untuk **Coolify** di VPS dengan domain API `https://api.sdu-project.web.id/`.
- **Web Server / Reverse Proxy**:
  - Di level container frontend, `my-app/nginx.conf` menangani routing SPA (`try_files $uri $uri/ /index.html`) dan cache header 30 hari untuk aset statis.
  - Reverse proxy SSL/TLS publik (Traefik/Nginx VPS pada Coolify) *(INFERRED dari penggunaan `https://api.sdu-project.web.id/` dan Coolify build variable; file konfigurasi proxy VPS tidak berada di repository)*.
- **CI/CD Workflow (`.github/workflows/ci.yml`)**:
  - Terdapat job `deploy-to-vps` menggunakan `appleboy/ssh-action@v1.0.3` yang hanya berjalan jika secret `VPS_HOST` terisi (menjalankan `git pull origin main && docker compose up -d --build`).

---

## 14. Technical Limitations and Recommendations

| Kategori | Kondisi / Kelemahan Saat Ini | Rekomendasi Perbaikan |
|---|---|---|
| **Security Gaps** | 1. Password plaintext & field `password` ikut dikembalikan di response `POST /login`.<br>2. Tidak ada autentikasi token (JWT/session) atau role middleware di backend.<br>3. `/upload-foto` & `/upload-profil` tidak membatasi ukuran/ekstensi file.<br>4. `/uploads/ktp/` dapat diakses terbuka tanpa autentikasi.<br>5. File legacy `backend/serverPostgreSQL.js` mengandung hardcoded connection config. | 1. Hash password dengan `bcrypt` & hapus `password` dari response `/login`.<br>2. Tambahkan middleware JWT + pengecekan role & ownership (`req.user.id`).<br>3. Terapkan `fileFilter` & `limits` (5 MB) di seluruh instance Multer.<br>4. Sajikan foto KTP melalui endpoint terproteksi khusus admin/pemilik.<br>5. Hapus `backend/serverPostgreSQL.js` dari repo. |
| **Functional Bugs** | 1. `KurirDashboard.jsx` membaca `item.total_harga`, sedangkan API mengirim `totalharga` → tampil `Rp 0`.<br>2. `ProtectedRoute.jsx` mengarahkan non-`user` (termasuk `kurir`) ke `/admin/dashboard` → berpotensi loop redirect dengan `AdminRoute`.<br>3. `POST /transaksi` mempercayai kalkulasi `totalharga` & `bonus` dari body client. | 1. Ubah `item.total_harga` menjadi `item.totalharga`.<br>2. Arahkan `role === 'kurir'` ke `/kurir/dashboard` di `ProtectedRoute.jsx`.<br>3. Hitung ulang `totalharga` & `bonus` di backend dari tabel `harga_sampah` & `target_bonus`. |
| **Maintainability & Technical Debt** | 1. `backend/server.js` berupa 1 file besar (~1790 baris).<br>2. Terdapat duplikasi endpoint harga (`PUT /harga/:id` vs `PUT /admin/harga/:id`) dan akses `fetch` langsung di `AdminSidebars.jsx` & `CardHarga.jsx` (tidak lewat `services/`).<br>3. Komponen unused (`pages/components/*`, `TransactionCard.jsx`, `CardManageUser.jsx`, dll.).<br>4. Belum ada automated tests. | 1. Pecah `server.js` menjadi `routes/`, `controllers/`, `middleware/`, `config/`.<br>2. Konsolidasikan seluruh HTTP calls ke `my-app/src/services/`.<br>3. Bersihkan file/komponen mati dan tambahkan unit/integration test (`vitest` / `jest` / `supertest`). |
| **Performance & UX** | 1. `my-app/dist` bundle JS ~938 kB (> 500 kB Vite warning) karena belum menggunakan code-splitting (`React.lazy`).<br>2. Tidak ada cleanup file foto lama saat ganti profil / foto kurir. | 1. Gunakan `React.lazy` + `Suspense` per modul role (`Admin`, `Kurir`, `User`).<br>2. Hapus file gambar lama saat update foto dan saat error pasca-upload. |
