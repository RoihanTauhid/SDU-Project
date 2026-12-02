# SDU (Sampah Daur Ulang)

> Platform Digital Pengelolaan & Penjemputan Sampah Daur Ulang Berbasis Insentif Ekonomi.

---

## 📌 Overview

SDU (Sampah Daur Ulang) adalah aplikasi web berbasis *full-stack* yang menjembatani warga, kurir penjemput, dan depo daur ulang dalam satu ekosistem terpadu. Aplikasi ini mentransformasikan pemilahan sampah anorganik rumah tangga menjadi insentif finansial langsung melalui sistem pemesanan penjemputan berbasis titik GPS, estimasi berat, penimbangan akurat, dan penerbitan slip/struk digital.

Dengan dukungan peran multi-user (*Warga, Admin, Kurir*), SDU mempermudah warga mendaur ulang tanpa harus keluar rumah, membantu kurir menavigasi rute penjemputan secara efisien, serta menyediakan pusat kendali operasional bagi admin untuk memvalidasi transaksi, memantau armada, dan mengelola fluktuasi tarif sampah secara transparan.

---

## ✨ Key Features

- **Portal Warga (User)**: Pengajuan penjemputan sampah interaktif dengan penentuan titik GPS (Leaflet Map), estimasi nilai tukar rupiah, pelacakan status jemput real-time, serta riwayat slip setoran digital.
- **Pusat Kendali Admin**: Dashboard analitik & grafik setoran, verifikasi identitas (KTP) warga, penyesuaian tarif sampah dinamis beserta pencatatan log riwayat harga, serta dispatch penugasan kurir ke pesanan masuk.
- **Portal Mobile Kurir**: Antarmuka responsif ramah seluler untuk kurir memantau daftar tugas aktif, membuka rute navigasi instan via Google Maps, komunikasi WhatsApp 1-klik ke warga, dan konfirmasi penyelesaian muatan.
- **Performa & Keamanan**: Caching tarif harga sampah via Redis untuk respon data cepat, sistem autentikasi dan route guard berbasis role (*Admin, User, Kurir*), serta penanganan berkas multi-part (KTP, sampah, kendaraan).

---

## 🛠 Tech Stack

| Kategori | Teknologi | Fungsi & Peran |
| :--- | :--- | :--- |
| **Frontend** | React (Vite) | Antarmuka pengguna Single Page Application (SPA) yang cepat & responsif |
| **Peta & Visual** | Leaflet & Chart.js | Penentuan koordinat titik jemput (GIS) & visualisasi grafik analitik |
| **Backend** | Node.js (Express.js) | Penyedia RESTful API, logika bisnis, autentikasi, & upload berkas |
| **Database** | MySQL 8.0 | Penyimpanan data relasional utama (pengguna, transaksi, tarif, kurir) |
| **Cache Engine** | Redis | In-memory caching untuk optimalisasi kueri tarif harga sampah |
| **DevOps** | Docker & Compose | Kontainerisasi multi-layanan untuk standarisasi lingkungan deploy |
| **CI/CD** | GitHub Actions | Otomatisasi pengujian dependensi, linting, build test, & deployment |

---

## 📁 Project Structure

```text
Project_SDU/
├── backend/                # REST API Express.js, routing, dan handler unggahan
│   ├── uploads/            # Direktori penyimpanan media (KTP, foto sampah, kurir)
│   ├── server.js           # Entry point server API & konfigurasi database
│   └── package.json        # Dependensi dan script backend
├── my-app/                 # Frontend React (Vite)
│   ├── src/                # Komponen antarmuka, layout, & halaman aplikasi
│   │   ├── pages/          # Halaman Warga, Admin, Kurir, dan Autentikasi
│   │   └── services/       # Modul integrasi HTTP client (Fetch API)
│   └── package.json        # Dependensi dan script frontend
├── .github/workflows/      # Konfigurasi pipeline CI/CD GitHub Actions
├── docker-compose.yml      # Orkestrasi kontainer (MySQL, Redis, Backend, Frontend)
├── sdu_db.sql              # Skema awal dan data inisialisasi database MySQL
└── README.md               # Dokumentasi utama proyek
```

---

## 🚀 Installation & Setup

### Prasyarat
- [Node.js](https://nodejs.org/) v20+ dan npm
- [MySQL](https://www.mysql.com/) v8.0 & [Redis](https://redis.io/) (atau [Docker Desktop](https://www.docker.com/))

### 1. Clone Repository
```bash
git clone https://github.com/RoiiHan/SDU-Project.git
cd SDU-Project
```

### 2. Opsi A: Menjalankan dengan Docker (Rekomendasi)
Jalankan seluruh layanan (Database, Redis, Backend, dan Frontend) dalam satu perintah:
```bash
docker compose up -d --build
```
Layanan dapat diakses di:
- **Frontend**: `http://localhost:8080` (atau port yang dipetakan)
- **Backend API**: `http://localhost:5001`

### 3. Opsi B: Menjalankan Secara Lokal (Development)

**A. Setup Backend**:
1. Masuk ke folder backend dan pasang dependensi:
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
   ```
3. Impor database dari file `sdu_db.sql` ke server MySQL lokal Anda.
4. Jalankan backend:
   ```bash
   npm run dev
   ```

**B. Setup Frontend**:
1. Buka terminal baru dan masuk ke folder frontend:
   ```bash
   cd my-app
   npm install
   ```
2. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
3. Buka browser di `http://localhost:5173/`.

---

## 👤 Author

- **Roihan Tauhid**
  - GitHub: [@RoiiHan](https://github.com/RoiiHan)
  - Email: roihanntauhidd@gmail.com
