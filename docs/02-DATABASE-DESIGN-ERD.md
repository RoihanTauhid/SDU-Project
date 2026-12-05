# 02 — Database Design & Entity Relationship Diagram (ERD)

## Daftar Isi
1. [Database Overview](#1-database-overview)
2. [Entity Relationship Diagram (ERD)](#2-entity-relationship-diagram-erd)
3. [Database Tables](#3-database-tables)
4. [Relationship Explanation](#4-relationship-explanation)
5. [Database Constraints](#5-database-constraints)
6. [Database Workflow](#6-database-workflow)
7. [Data Integrity and Security](#7-data-integrity-and-security)
8. [Database Limitations and Recommendations](#8-database-limitations-and-recommendations)

---

## 1. Database Overview

| Atribut | Implementasi Aktual |
|---|---|
| **Database Engine** | MySQL (`InnoDB` storage engine) |
| **Database Version** | `8.0.46` *(tercatat pada header dump `sdu_db.sql`)*; `mysql:8.0` *(dikonfigurasi pada `docker-compose.yml`)* |
| **Database Name** | `sdu_db` |
| **Driver / Query Builder** | `mysql2` v`^3.22.6` *(menggunakan raw SQL parameterized queries via `mysql.createPool`, tanpa ORM)* |
| **Secondary Cache Store** | Redis (`redis` v`^6.3.1`, image `redis:alpine` di `docker-compose.yml`) untuk caching data master (`cache:harga_sampah`, `cache:target_bonus`) |
| **Database Architecture** | Single relational database (`sdu_db`) + in-memory cache layer (Redis). Skema awal diimpor dari `sdu_db.sql`, dilengkapi *startup auto-migration* terbatas pada `backend/server.js` untuk tabel `target_bonus`, `kurir`, serta kolom `transaksi.bonus`, `transaksi.kurir_id`, dan enum `user.role`. |
| **Naming Convention** | `snake_case` pada nama tabel (`harga_sampah`, `log_harga`, `target_bonus`) dan sebagian besar kolom (`user_id`, `kurir_id`, `no_hp`, `status_verifikasi`, `created_at`), dengan variasi penggabungan kata tanpa pemisah pada beberapa kolom lama (`totalharga`, `harga100gr`). |
| **Primary Key Strategy** | Surrogate integer auto-increment (`id INT NOT NULL AUTO_INCREMENT PRIMARY KEY`) di seluruh 6 tabel. |
| **Timestamp Convention** | Tipe `TIMESTAMP` dengan `DEFAULT CURRENT_TIMESTAMP`. **Catatan penting**: Pada `user.created_at` dan `transaksi.created_at` di `sdu_db.sql`, terdapat klausa `ON UPDATE CURRENT_TIMESTAMP`, sedangkan `kurir.updated_at` dan `target_bonus.updated_at` memisahkan kolom `updated_at`. |
| **Catatan File Legacy** | Terdapat file `backend/serverPostgreSQL.js` yang tidak direferensikan di `package.json` (`pg` tidak terpasang). Aplikasi aktif 100% menggunakan MySQL di `backend/server.js`. |

---

## 2. Entity Relationship Diagram (ERD)

Diagram berikut menggambarkan seluruh **6 tabel aktual** di `sdu_db.sql`. Relasi ditandai dengan keterangan apakah constraint bersifat **FK fisik (SQL `FOREIGN KEY`)** atau **relasi logis (hanya di level query aplikasi `backend/server.js`)**:

```mermaid
erDiagram
    user {
        int id PK "AUTO_INCREMENT"
        varchar_100 nama "NOT NULL"
        varchar_16 nik "NULLABLE"
        varchar_50 username "NULLABLE"
        varchar_20 no_hp "NOT NULL"
        varchar_255 password "NOT NULL"
        enum role "admin | user | kurir"
        enum status_verifikasi "pending | verified | rejected"
        text catatan_verifikasi "NULLABLE"
        timestamp created_at "DEFAULT/ON UPDATE CURRENT_TIMESTAMP"
        text alamat "NOT NULL"
        varchar_255 foto_profil "NOT NULL"
        varchar_255 foto_ktp "DEFAULT ''"
    }

    kurir {
        int id PK "AUTO_INCREMENT"
        int user_id FK "NOT NULL -> user.id ON DELETE CASCADE"
        varchar_100 nama "NOT NULL"
        enum jenis_kelamin "Laki-laki | Perempuan"
        int umur "NOT NULL"
        varchar_20 no_hp "NOT NULL"
        varchar_255 foto_ktp "DEFAULT ''"
        varchar_255 foto_kurir "DEFAULT ''"
        varchar_255 foto_kendaraan "DEFAULT ''"
        varchar_20 plat_kendaraan "NOT NULL"
        varchar_50 jenis_kendaraan "NOT NULL"
        enum status "tersedia | bertugas | nonaktif"
        timestamp created_at "DEFAULT CURRENT_TIMESTAMP"
        timestamp updated_at "ON UPDATE CURRENT_TIMESTAMP"
    }

    transaksi {
        int id PK "AUTO_INCREMENT"
        int user_id "NOT NULL (Relasi logis -> user.id)"
        int kurir_id "NULLABLE (Relasi logis -> kurir.id)"
        varchar_100 kategori "NOT NULL"
        text keterangan "NOT NULL"
        int berat "NOT NULL (dalam gram)"
        varchar_255 lokasi "NOT NULL"
        int harga100gr "NOT NULL"
        int totalharga "NOT NULL"
        int bonus "DEFAULT 0"
        varchar_50 status "NOT NULL"
        timestamp created_at "DEFAULT/ON UPDATE CURRENT_TIMESTAMP"
        decimal_10_8 latitude "NULLABLE"
        decimal_11_8 longitude "NULLABLE"
        varchar_255 foto "NULLABLE"
    }

    harga_sampah {
        int id PK "AUTO_INCREMENT"
        varchar_100 kategori "NOT NULL"
        int harga "NOT NULL (per 100 gram)"
    }

    log_harga {
        int id PK "AUTO_INCREMENT"
        varchar_100 kategori "NOT NULL (Ref logis -> harga_sampah.kategori)"
        int harga_lama "NOT NULL"
        int harga_baru "NOT NULL"
        varchar_100 diubah_oleh "NOT NULL"
        varchar_50 role "DEFAULT Admin Operasional"
        timestamp created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    target_bonus {
        int id PK "AUTO_INCREMENT"
        int min_berat "DEFAULT 20 (dalam Kg)"
        int bonus "DEFAULT 5000 (Rupiah)"
        tinyint_1 is_active "DEFAULT 1"
        timestamp updated_at "ON UPDATE CURRENT_TIMESTAMP"
    }

    user ||--o| kurir : "memiliki profil kurir (FK user_id)"
    user ||--o{ transaksi : "mengajukan setoran (relasi query user_id)"
    kurir ||--o{ transaksi : "menjemput setoran (relasi query kurir_id)"
    harga_sampah ||--o{ log_harga : "riwayat perubahan kategori (relasi logis)"
```

---

## 3. Database Tables

Berikut spesifikasi detail setiap tabel berdasarkan `sdu_db.sql` dan pernyataan DDL pada `backend/server.js`.

### 3.1 Tabel `user`
Menyimpan seluruh akun pengguna aplikasi lintas peran (`admin`, `user`, `kurir`), termasuk data identitas formal warga (NIK, alamat, KTP) dan status verifikasi.

| Column | Data Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `int` | NO | `AUTO_INCREMENT` | PK | ID unik pengguna. |
| `nama` | `varchar(100)` | NO | - | - | Nama lengkap pengguna (sesuai KTP untuk warga). |
| `nik` | `varchar(16)` | YES | `NULL` | - | Nomor Induk Kependudukan 16 digit (diisi saat registrasi warga). |
| `username` | `varchar(50)` | YES | `NULL` | - | Username huruf kecil untuk login. |
| `no_hp` | `varchar(20)` | NO | - | - | Nomor HP / WhatsApp aktif (juga dipakai sebagai alternatif login). |
| `password` | `varchar(255)` | NO | - | - | Kata sandi pengguna *(disimpan plaintext)*. |
| `role` | `enum('admin','user','kurir')` | NO | - | - | Peran akun untuk otorisasi di aplikasi. |
| `status_verifikasi` | `enum('pending','verified','rejected')` | NO | `'pending'` | - | Status verifikasi identitas warga oleh Admin. |
| `catatan_verifikasi` | `text` | YES | `NULL` | - | Alasan penolakan dari Admin jika status `'rejected'`. |
| `created_at` | `timestamp` | NO | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | - | Timestamp baris *(ikut berubah setiap `UPDATE` di skema `sdu_db.sql`)*. |
| `alamat` | `text` | NO | - | - | Alamat rumah lengkap acuan penjemputan. |
| `foto_profil` | `varchar(255)` | NO | - | - | Nama file foto profil di `uploads/profil/` (atau `uploads/kurir/` bagi kurir saat dibuat admin). |
| `foto_ktp` | `varchar(255)` | NO | `''` | - | Nama file foto KTP di `uploads/ktp/` (warga) atau `uploads/kurir/` (kurir). |

- **Charset & Collation**: `utf8mb4` / `utf8mb4_general_ci`.
- **Constraint & Index**: Hanya `PRIMARY KEY (id)`. Belum memiliki SQL `UNIQUE` index untuk `nik`, `username`, maupun `no_hp` (pengecekan duplikat dilakukan di aplikasi saat `POST /register` dan `POST /admin/kurir`).
- **Relasi**: Terhubung 1-to-1 ke `kurir` melalui `kurir.user_id` (`FOREIGN KEY`) dan 1-to-Many secara logis ke `transaksi.user_id`.

---

### 3.2 Tabel `kurir`
Menyimpan profil armada dan status operasional petugas kurir lapangan yang terikat ke akun login di tabel `user`.

| Column | Data Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `int` | NO | `AUTO_INCREMENT` | PK | ID unik profil kurir. |
| `user_id` | `int` | NO | - | FK, IDX | Referensi ke `user.id` (`ON DELETE CASCADE`). |
| `nama` | `varchar(100)` | NO | - | - | Nama lengkap kurir (disinkronkan dengan `user.nama`). |
| `jenis_kelamin` | `enum('Laki-laki','Perempuan')` | YES | `'Laki-laki'` | - | Jenis kelamin kurir. |
| `umur` | `int` | NO | - | - | Usia kurir dalam tahun. |
| `no_hp` | `varchar(20)` | NO | - | - | Nomor WhatsApp aktif kurir (disinkronkan dengan `user.no_hp`). |
| `foto_ktp` | `varchar(255)` | YES | `''` | - | Nama file foto KTP kurir di `uploads/kurir/`. |
| `foto_kurir` | `varchar(255)` | YES | `''` | - | Nama file pasfoto kurir di `uploads/kurir/`. |
| `foto_kendaraan` | `varchar(255)` | YES | `''` | - | Nama file foto kendaraan armada di `uploads/kurir/`. |
| `plat_kendaraan` | `varchar(20)` | NO | - | - | Nomor polisi kendaraan (disimpan huruf kapital). |
| `jenis_kendaraan` | `varchar(50)` | NO | - | - | Jenis armada (misal: Motor, Tosa / Roda 3, Mobil Pickup, Becak Motor, Gerobak). |
| `status` | `enum('tersedia','bertugas','nonaktif')` | YES | `'tersedia'` | - | Status ketersediaan kurir di lapangan. |
| `created_at` | `timestamp` | YES | `CURRENT_TIMESTAMP` | - | Waktu pembuatan data kurir. |
| `updated_at` | `timestamp` | YES | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | - | Waktu pembaruan terakhir profil/status kurir. |

- **Charset & Collation**: `utf8mb4` / `utf8mb4_0900_ai_ci`.
- **Constraint & Index**: `PRIMARY KEY (id)`, `KEY user_id (user_id)`, `CONSTRAINT kurir_ibfk_1 FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE`.
- **Sinkronisasi DDL**: Juga dibuat otomatis di `backend/server.js` via `CREATE TABLE IF NOT EXISTS kurir` saat startup.

---

### 3.3 Tabel `transaksi`
Menyimpan seluruh pengajuan dan riwayat transaksi setor sampah warga beserta data penimbangan/estimasi, koordinat GPS, bonus, status alur jemput, dan penugasan kurir.

| Column | Data Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `int` | NO | `AUTO_INCREMENT` | PK | ID unik transaksi. |
| `user_id` | `int` | NO | - | - | ID warga penyetor *(relasi logis ke `user.id`, tanpa SQL FK)*. |
| `kurir_id` | `int` | YES | `NULL` | - | ID kurir penjemput yang ditugaskan *(relasi logis ke `kurir.id`, tanpa SQL FK)*. |
| `kategori` | `varchar(100)` | NO | - | - | Nama kategori material sampah (misal `plastik`, `kardus`, `botol`). |
| `keterangan` | `text` | NO | - | - | Catatan material warga + tag jadwal waktu jemput (`[Waktu: Pagi/Sore...]`). |
| `berat` | `int` | NO | - | - | Perkiraan/bobot sampah dalam satuan **gram** (di UI ditampilkan `berat / 1000` Kg). |
| `lokasi` | `varchar(255)` | NO | - | - | Alamat teks titik penjemputan. |
| `harga100gr` | `int` | NO | - | - | Snapshot tarif per 100 gram saat transaksi diajukan (Rupiah). |
| `totalharga` | `int` | NO | - | - | Total estimasi pencairan dalam Rupiah (harga dasar + bonus). |
| `bonus` | `int` | YES | `0` | - | Nilai insentif bonus target yang didapat pada transaksi ini (Rupiah). |
| `status` | `varchar(50)` | NO | - | - | Status transaksi (`Menunggu`, `Diproses`, `Dijemput`, `Selesai`). |
| `created_at` | `timestamp` | NO | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | - | Timestamp transaksi *(ikut berubah saat status transaksi di-`UPDATE` di `sdu_db.sql`)*. |
| `latitude` | `decimal(10,8)` | YES | `NULL` | - | Koordinat lintang GPS penjemputan. |
| `longitude` | `decimal(11,8)` | YES | `NULL` | - | Koordinat bujur GPS penjemputan. |
| `foto` | `varchar(255)` | YES | `NULL` | - | Nama file foto bukti sampah di `uploads/transaksi/`. |

- **Charset & Collation**: `utf8mb4` / `utf8mb4_general_ci`.
- **Constraint & Index**: Hanya `PRIMARY KEY (id)`. Belum ada index sekunder atau `FOREIGN KEY` pada `user_id` maupun `kurir_id`.

---

### 3.4 Tabel `harga_sampah`
Menyimpan master tarif pembelian sampah per kategori dalam basis satuan per **100 gram**.

| Column | Data Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `int` | NO | `AUTO_INCREMENT` | PK | ID unik kategori tarif. |
| `kategori` | `varchar(100)` | NO | - | - | Kode/nama kategori sampah (data awal: `plastik`, `kardus`, `botol`, `kaleng`, `Besi`, `pecah_belah`). |
| `harga` | `int` | NO | - | - | Harga beli per 100 gram dalam Rupiah (dikalikan 10 untuk tarif per Kg). |

- **Charset & Collation**: `utf8mb4` / `utf8mb4_general_ci`.
- **Data Awal (`sdu_db.sql`)**: 6 baris (`plastik`: 250, `kardus`: 250, `botol`: 700, `kaleng`: 500, `Besi`: 1000, `pecah_belah`: 600).

---

### 3.5 Tabel `log_harga`
Menyimpan riwayat audit perubahan tarif master pada tabel `harga_sampah`.

| Column | Data Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `int` | NO | `AUTO_INCREMENT` | PK | ID unik log audit. |
| `kategori` | `varchar(100)` | NO | - | - | Nama kategori yang tarifnya diubah. |
| `harga_lama` | `int` | NO | - | - | Tarif lama per 100 gram sebelum diubah. |
| `harga_baru` | `int` | NO | - | - | Tarif baru per 100 gram setelah diubah. |
| `diubah_oleh` | `varchar(100)` | NO | - | - | Nama admin pengubah (default aplikasi: `'Admin Utama'`). |
| `role` | `varchar(50)` | YES | `'Admin Operasional'` | - | Label jabatan/role pengubah. |
| `created_at` | `timestamp` | YES | `CURRENT_TIMESTAMP` | - | Waktu terjadinya perubahan tarif. |

- **Charset & Collation**: `utf8mb4` / `utf8mb4_general_ci`.

---

### 3.6 Tabel `target_bonus`
Menyimpan konfigurasi global program insentif volume setoran sampah warga (hanya menggunakan baris `id = 1`).

| Column | Data Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `int` | NO | `AUTO_INCREMENT` | PK | ID konfigurasi (aplikasi selalu mengkueri dan meng-update `id = 1`). |
| `min_berat` | `int` | YES | `20` | - | Ambang batas minimal berat setoran (dalam **Kg**) untuk meraih bonus. |
| `bonus` | `int` | YES | `5000` | - | Nominal bonus tunai tambahan (dalam **Rupiah**). |
| `is_active` | `tinyint(1)` | YES | `1` | - | Status aktivasi program (`1` = aktif, `0` = nonaktif). |
| `updated_at` | `timestamp` | YES | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | - | Waktu pembaruan terakhir pengaturan bonus. |

- **Charset & Collation**: `utf8mb4` / `utf8mb4_0900_ai_ci`.
- **Sinkronisasi DDL**: Dibuat otomatis saat startup di `backend/server.js` beserta inisialisasi baris default `id = 1` via `INSERT ... ON DUPLICATE KEY UPDATE id=id`.

---

## 4. Relationship Explanation

1. **`user` (1) — (0..1) `kurir` (One-to-One via `kurir.user_id`)**
   - Setiap petugas kurir memiliki 1 akun login pada tabel `user` (`role = 'kurir'`) dan 1 profil kendaraan/operasional pada tabel `kurir` dengan `kurir.user_id` merujuk ke `user.id`.
   - Dijaga oleh SQL `FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE`.
   - Query `GET /kurir/profil/:userId` menggunakan `LIMIT 1`.

2. **`user` (1) — (0..N) `transaksi` (One-to-Many logis via `transaksi.user_id`)**
   - Satu akun warga dapat memiliki banyak transaksi setoran sampah; setiap transaksi dimiliki oleh satu `user_id`.
   - Tidak ada SQL `FOREIGN KEY` di `sdu_db.sql`; relasi digunakan dalam query `JOIN user ON transaksi.user_id = user.id` (`GET /admin/transaksi/`, `GET /admin/transaksi-terbaru`, `GET /kurir/tugas/:kurirId`) dan `LEFT JOIN transaksi ON user.id = transaksi.user_id` (`GET /admin/user`, `GET /admin/user/:id`).

3. **`kurir` (0..1) — (0..N) `transaksi` (One-to-Many opsional / logis via `transaksi.kurir_id`)**
   - Satu kurir dapat ditugaskan ke banyak transaksi (multi-order). Saat transaksi baru dibuat (`Menunggu`), `kurir_id` bernilai `NULL`.
   - Tidak ada SQL `FOREIGN KEY` di `sdu_db.sql`; relasi digunakan lewat `LEFT JOIN kurir ON transaksi.kurir_id = kurir.id` (`GET /transaksi/user/:userId`, `GET /admin/transaksi/`).
   - Saat kurir dihapus (`DELETE /admin/kurir/:id`), backend terlebih dahulu mengatur `UPDATE transaksi SET kurir_id = NULL WHERE kurir_id = ?`.

4. **`harga_sampah` — `log_harga` (One-to-Many logis via nama `kategori`)**
   - `log_harga` mencatat historis perubahan harga untuk nama `kategori` pada `harga_sampah`, tanpa `harga_id` foreign key.

---

## 5. Database Constraints

| Tabel | Primary Key | Foreign Key | Unique | Check | Indexes Tambahan | Behavior Penghapusan |
|---|---|---|---|---|---|---|
| `user` | `id` | Tidak ada | **Tidak ada di SQL** *(validasi duplikat `nik`, `username`, `no_hp` di aplikasi)* | Tidak ada | Tidak ada | `DELETE` dari `admin/kurir/:id` memicu cascade ke `kurir` |
| `kurir` | `id` | `user_id -> user(id)` | Tidak ada | Tidak ada *(ENUM status & jenis_kelamin)* | `KEY user_id (user_id)` | `ON DELETE CASCADE` dari `user`; di aplikasi `DELETE /admin/kurir/:id` juga me-`NULL`-kan `transaksi.kurir_id` lalu menghapus `user` & `kurir` |
| `transaksi` | `id` | **Tidak ada di SQL** | Tidak ada | Tidak ada | Tidak ada | Tidak ada operasi `DELETE /transaksi` di API |
| `harga_sampah` | `id` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | Tidak ada operasi `DELETE` kategori harga di API |
| `log_harga` | `id` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | Append-only |
| `target_bonus` | `id` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | Single-row config (`id = 1`) |

---

## 6. Database Workflow

### 6.1 Insert & Registrasi Multi-Tabel
- **Registrasi Warga (`POST /register`)**: Memeriksa duplikasi `no_hp`, `username`, dan `nik` lewat `SELECT`, lalu `INSERT INTO user` dengan `role='user'` dan `status_verifikasi='pending'`.
- **Tambah Kurir (`POST /admin/kurir`)**: Memeriksa duplikasi `username`/`no_hp`, melakukan `INSERT INTO user` (`role='kurir'`, `status_verifikasi='verified'`), mengambil `uRes.insertId`, lalu melakukan `INSERT INTO kurir`. *(Catatan: Tidak menggunakan SQL `START TRANSACTION` / `COMMIT`, sehingga bila insert ke `kurir` gagal, baris di `user` sudah telanjur masuk).*
- **Buat Transaksi (`POST /transaksi`)**: Memvalidasi `user.status_verifikasi === 'verified'`, lalu `INSERT INTO transaksi` dengan `status='Menunggu'`.

### 6.2 Update & Sinkronisasi Relasional
- **Verifikasi Warga (`PUT /admin/user/:id/verifikasi`)**: Mengubah `user.status_verifikasi` dan `user.catatan_verifikasi`.
- **Update Harga & Audit (`PUT /admin/harga/:id`)**: Membaca harga lama (`SELECT kategori, harga`), meng-update `harga_sampah`, meng-invalidasi cache Redis `cache:harga_sampah`, dan bila `oldPrice !== newPrice` menyisipkan rekaman ke `log_harga`.
- **Penugasan & Penyelesaian Order (`PUT /admin/transaksi/:id/tugaskan-kurir`, `PUT /admin/transaksi/:id`, `PUT /kurir/transaksi/:id/status`)**:
  - Penugasan meng-update `transaksi.kurir_id` dan `transaksi.status`, diikuti `UPDATE kurir SET status = 'bertugas'`.
  - Penyelesaian (`status === 'Selesai'`) menjalankan kueri `SELECT COUNT(*) AS activeCount FROM transaksi WHERE kurir_id = ? AND status IN ('Dijemput', 'Diproses')`; jika `0`, meng-update `kurir.status = 'tersedia'`.
- **Update Kurir (`PUT /admin/kurir/:id`)**: Meng-update `kurir`, lalu menyinkronkan `nama`, `no_hp`, `foto_profil` (dari `foto_kurir`), dan opsional `password` ke tabel `user`.

### 6.3 Delete Behavior
- **Hapus Kurir (`DELETE /admin/kurir/:id`)**:
  1. Mengambil `user_id` dari `kurir`.
  2. Melepas relasi pada riwayat transaksi: `UPDATE transaksi SET kurir_id = NULL WHERE kurir_id = ?`.
  3. Menghapus akun login: `DELETE FROM user WHERE id = ?` (sekaligus memicu `ON DELETE CASCADE` ke `kurir`).
  4. Menjalankan `DELETE FROM kurir WHERE id = ?`.
- Tidak ada mekanisme *soft delete* (`deleted_at` tidak ditemukan pada tabel mana pun).

### 6.4 Caching Read-Through & Cache Invalidation (Redis)
- `GET /harga` membaca `cache:harga_sampah` dari Redis; jika *miss*, membaca `harga_sampah` di MySQL dan menyimpannya ke Redis dengan TTL `3600` detik. `PUT /harga/:id`, `POST /admin/harga`, dan `PUT /admin/harga/:id` memanggil `delCache("cache:harga_sampah")`.
- `GET /target-bonus` membaca `cache:target_bonus`; jika *miss*, membaca `target_bonus WHERE id = 1` dan menyimpannya dengan TTL `3600` detik. `PUT /admin/target-bonus` memanggil `delCache("cache:target_bonus")`.

---

## 7. Data Integrity and Security

1. **Referential Integrity**:
   - Hanya relasi `kurir.user_id -> user.id` yang dijamin pada tingkat engine InnoDB (`ON DELETE CASCADE`).
   - Relasi `transaksi.user_id` dan `transaksi.kurir_id` hanya dijaga oleh logika aplikasi. Jika sebuah baris `user` dihapus langsung via SQL tanpa lewat API, data di `transaksi` akan menjadi *orphan record*.
2. **Data Isolation & Ownership**:
   - Query transaksi warga (`GET /transaksi/user/:userId`, `GET /dashboard/user/:userId`) dan tugas kurir (`GET /kurir/tugas/:kurirId`) memfilter berdasarkan parameter `:userId` / `:kurirId` dari URL. Karena tidak ada middleware autentikasi JWT/session di backend, tidak ada verifikasi kepemilikan server-side bahwa `:userId` pada URL sama dengan user yang sedang login.
3. **Sensitive Data & Password Storage**:
   - Kolom `user.password` disimpan dalam bentuk **plaintext** (tanpa hashing `bcrypt`/`argon2`), dan dicocokkan langsung lewat SQL (`AND password = ?` atau `rows[0].password !== currentPassword`).
   - Data sensitif warga berupa `nik` dan berkas `foto_ktp` tersimpan di tabel `user` serta folder statis `backend/uploads/ktp/` dan `backend/uploads/kurir/`.
   - **Pengecualian kolom sensitif pada query publik/admin**: Query `GET /admin/user`, `GET /admin/user/:id`, dan `GET /user/:id` secara eksplisit memilih kolom tanpa mengembalikan `password`; namun `POST /login` menjalankan `SELECT * FROM user` dan mengembalikan seluruh objek `user` (termasuk field `password`) dalam JSON response!

---

## 8. Database Limitations and Recommendations

| Area | Temuan Kondisi Aktual | Rekomendasi Optimasi / Perbaikan |
|---|---|---|
| **Timestamp `created_at` Overwrite** | `user.created_at` dan `transaksi.created_at` memakai `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`, sehingga tanggal daftar/pengajuan berubah saat record diperbarui. | Ubah `created_at` menjadi `DEFAULT CURRENT_TIMESTAMP` saja dan tambahkan kolom `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`. |
| **Missing Foreign Keys** | `transaksi.user_id` dan `transaksi.kurir_id` tidak memiliki FK constraint di MySQL. | Tambahkan `FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE RESTRICT` dan `FOREIGN KEY (kurir_id) REFERENCES kurir(id) ON DELETE SET NULL`. |
| **Missing Indexes** | Belum ada index pada `transaksi(user_id)`, `transaksi(kurir_id)`, `transaksi(status)`, `transaksi(created_at)`, `user(role, status_verifikasi)`, dan `harga_sampah(kategori)`. | Tambahkan index B-Tree pada kolom-kolom filter & `JOIN` tersebut untuk mempercepat kueri dashboard, riwayat, dan grafik. |
| **Missing `UNIQUE` Constraints** | `user.username`, `user.nik`, dan `user.no_hp` tidak memiliki `UNIQUE` constraint di SQL (rentan race condition saat registrasi bersamaan). | Tambahkan `UNIQUE INDEX` untuk `username`, `nik` (nullable unique di MySQL), dan `no_hp`. |
| **Charset Campuran** | `user`, `transaksi`, `harga_sampah`, `log_harga` menggunakan `utf8mb4_general_ci`, sedangkan `kurir` dan `target_bonus` menggunakan `utf8mb4_0900_ai_ci`. | Seragamkan seluruh tabel ke satu collation standar MySQL 8.0 (`utf8mb4_0900_ai_ci` atau `utf8mb4_unicode_ci`). |
| **Ketidaksesuaian Nama Kolom / Tipe Status** | `transaksi.status` bertipe `VARCHAR(50)` bebas (bukan `ENUM`), sementara `KurirDashboard.jsx` salah mereferensikan `total_harga` (seharusnya `totalharga`). `POST /login` mengembalikan `SELECT *` yang membawa field `password`. | Pertimbangkan migrasi `transaksi.status` ke `ENUM`, perbaiki pembacaan kolom di frontend, dan hapus field `password` dari respons `POST /login` serta hash password dengan `bcrypt`. |
| **Atomicity Multi-Step Write** | `POST /admin/kurir` dan `DELETE /admin/kurir/:id` melakukan multiple query berurutan tanpa SQL Transaction. | Bungkus dengan `connection.beginTransaction()` / `commit()` / `rollback()`. |
