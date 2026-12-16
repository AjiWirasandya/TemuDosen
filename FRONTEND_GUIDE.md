# Panduan Frontend — Dosen Reservation

> **Untuk AI asisten yang membaca dokumen ini:** ini adalah kontrak API backend yang SUDAH JADI dan sudah diuji.
> Jangan mengarang endpoint, nama field, atau format respons di luar dokumen ini.
> Jika butuh data yang tidak tersedia di sini, tanyakan ke developer, jangan diasumsikan.

## 1. Konteks proyek

Aplikasi web reservasi konsultasi mahasiswa dengan dosen.

- **Frontend:** React + Vite, berjalan di `http://localhost:5173`
- **Backend:** Node.js + Express, berjalan di `http://localhost:5000`
- **Base URL API:** `http://localhost:5000/api`
- **Auth:** JWT (berlaku 1 hari), dikirim lewat header `Authorization: Bearer <token>`
- **Role:** `student` (mahasiswa) dan `lecturer` (dosen). Tidak ada halaman admin.

Backend sudah mengizinkan CORS dari `http://localhost:5173`. Jika frontend berjalan di port lain, backend perlu mengubah `CORS_ORIGIN` di `.env`.

## 2. Menjalankan backend di laptop sendiri

Frontend tidak bisa diuji tanpa backend yang hidup. Butuh PostgreSQL terpasang.

1. Clone repo, lalu restore database dari `database/dosen_reservation.sql` (lihat bagian 9).
2. `cd backend` → `npm install`
3. Salin `backend/.env.example` menjadi `backend/.env`, isi password PostgreSQL-mu, `JWT_SECRET` (string acak apa saja), dan `LECTURER_REGISTRATION_CODE`.
4. `npm run dev` → buka `http://localhost:5000/api/health`, harus muncul `"database": "connected"`.

## 3. Aturan umum respons

**Sukses** selalu dibungkus `data`:

```json
{ "data": { ... } }
```

Dengan `fetch`: `const json = await res.json(); json.data`.
Dengan `axios`: `res.data.data` (axios menambah satu lapisan `data` sendiri).

**Gagal** selalu berbentuk:

```json
{ "error": { "message": "Pesan dalam Bahasa Indonesia, aman ditampilkan ke user" } }
```

Tampilkan `error.message` langsung ke user (toast/alert).

| Status | Arti | Yang dilakukan frontend |
|---|---|---|
| 200 / 201 | Sukses | Tampilkan data |
| 400 | Input salah | Tampilkan pesan error di form |
| 401 | Belum login / token kedaluwarsa | Hapus token, arahkan ke halaman login |
| 403 | Role tidak berhak | Tampilkan pesan, jangan tampilkan fitur itu untuk role tersebut |
| 404 | Data tidak ada (termasuk data milik orang lain) | Tampilkan "tidak ditemukan" |
| 409 | Bentrok (slot sudah dibooking, status tidak bisa diubah) | Tampilkan pesan, lalu muat ulang data |
| 500 | Error server | Tampilkan pesan umum |

### Format data

- `date`: string `"YYYY-MM-DD"`, contoh `"2026-12-15"`
- `startTime` / `endTime`: string `"HH:MM"` (24 jam), contoh `"09:00"`
- `createdAt` / `updatedAt`: string `"2026-12-11 18:06:55.5"` (waktu lokal server, tanpa zona waktu). Untuk ditampilkan cukup ambil 16 karakter pertama.
- Semua `id` berupa angka (integer).

## 4. Auth

### POST `/auth/login` (publik)

Request:
```json
{ "email": "mhs1@kampus.ac.id", "password": "mhs123" }
```

Response 200:
```json
{
  "data": {
    "token": "eyJhbGciOi...",
    "user": { "id": 4, "email": "mhs1@kampus.ac.id", "name": "Budi Santoso", "role": "student" }
  }
}
```

Simpan `token` dan `user` (misalnya di `localStorage`). Arahkan halaman berdasarkan `user.role`.
Gagal: 401 `"Email atau password salah"`.

### POST `/auth/register` (publik)

Satu endpoint untuk mahasiswa dan dosen, dibedakan oleh `role`.

Mahasiswa (pendaftaran terbuka):
```json
{
  "role": "student",
  "name": "Mahasiswa Baru",
  "email": "baru@kampus.ac.id",
  "password": "minimal6",
  "studentNumber": "220003",
  "faculty": "Fakultas Ilmu Komputer",
  "studyProgram": "Teknik Informatika",
  "academicYear": 2024
}
```

Dosen (butuh kode pendaftaran dari `LECTURER_REGISTRATION_CODE` di `.env` backend):
```json
{
  "role": "lecturer",
  "name": "Sari Wulandari",
  "email": "sari@kampus.ac.id",
  "password": "minimal6",
  "lecturerNumber": "0022",
  "faculty": "Fakultas Ilmu Komputer",
  "studyProgram": "Sistem Informasi",
  "academicTitle": "M.T.",
  "bio": "opsional",
  "registrationCode": "kode-dari-pengelola"
}
```

Response 201: sama persis dengan login (langsung dapat token, user otomatis masuk).
Gagal: 400 (field kurang, email tidak valid, password < 6, nama < 3 huruf, angkatan di luar 1990–tahun ini),
403 (kode pendaftaran dosen salah, atau pendaftaran dosen ditutup karena kode di `.env` kosong),
409 (email, NIM, atau NIP/NIDN sudah terdaftar).

### GET `/auth/me` (login)

Response 200:
```json
{
  "data": {
    "id": 4, "email": "mhs1@kampus.ac.id", "name": "Budi Santoso",
    "role": "student", "status": "active",
    "studentId": 1, "lecturerId": null
  }
}
```

Untuk akun dosen, `lecturerId` terisi dan `studentId` bernilai `null`.
Pakai endpoint ini saat aplikasi dibuka untuk memeriksa token masih berlaku.

## 5. Dosen dan slot

### Konsep penting: slot = rentang waktu

Dosen membuka **slot berupa rentang**, misalnya `09:00–12:00`. Mahasiswa memilih **jam mulai dan durasi** di dalam rentang itu, misalnya `09:20` selama `20` menit. Beberapa mahasiswa bisa booking di satu slot selama waktunya tidak bertabrakan.

Aturan waktu (divalidasi backend):
- Jam mulai harus kelipatan **5 menit** (`09:00`, `09:05`, ... ; `09:03` ditolak)
- Durasi minimal **10 menit**, kelipatan 5
- Harus berada di dalam rentang slot dan belum lewat

Setiap slot dikirim lengkap dengan:
- `booked`: waktu yang sudah diambil (tanpa nama mahasiswa)
- `free`: rentang yang masih bisa dibooking. **Gunakan ini untuk membangun pilihan jam di UI.**

### GET `/lecturers?search=` (login)

`search` opsional, mencari di nama, fakultas (`faculty`), dan program studi (`studyProgram`).

```json
{
  "data": [
    {
      "id": 1, "userId": 1, "name": "Dr. Andi Pratama", "email": "dosen1@kampus.ac.id",
      "lecturerNumber": "D001", "faculty": "Fakultas Ilmu Komputer",
      "studyProgram": "Teknik Informatika", "academicTitle": "Dr., M.Kom.",
      "bio": "Rekayasa perangkat lunak"
    }
  ]
}
```

Gunakan `id` (bukan `userId`) untuk endpoint dosen lainnya.

### GET `/lecturers/:id` (login)

Satu objek dengan bentuk yang sama seperti item di atas.

### GET `/lecturers/:id/availabilities` (login)

Slot mendatang yang masih punya waktu kosong.

```json
{
  "data": [
    {
      "id": 7, "lecturerId": 1, "date": "2026-12-15",
      "startTime": "09:00", "endTime": "12:00", "status": "open",
      "booked": [
        { "startTime": "09:30", "endTime": "09:50", "status": "approved" }
      ],
      "free": [
        { "startTime": "09:00", "endTime": "09:30", "minutes": 30 },
        { "startTime": "09:50", "endTime": "12:00", "minutes": 130 }
      ]
    }
  ]
}
```

Saran UI form booking:
1. Mahasiswa memilih durasi: `15`, `20`, `30`, `45`, atau `60` menit.
2. Tampilkan pilihan jam mulai: untuk setiap rentang di `free`, buat opsi setiap 5 menit dari `startTime` sampai `endTime − durasi`.
3. Urutkan opsi yang menempel ke awal rentang kosong di paling atas, supaya tidak tercipta celah kecil yang tidak terpakai.

Untuk slot hari ini, `free` sudah otomatis dimulai dari waktu sekarang (dibulatkan ke atas ke 5 menit).

### GET `/availabilities/me` (dosen)

Semua slot milik dosen yang login, termasuk yang `closed`, dengan `booked` dan `free`. Bentuk item sama seperti di atas.

### POST `/availabilities` (dosen)

```json
{ "date": "2026-12-15", "startTime": "09:00", "endTime": "12:00" }
```

Menit pada `startTime` dan `endTime` harus kelipatan 5, panjang minimal 10 menit.
Response 201: satu objek slot (dengan `booked` dan `free`).
Gagal: 400 (format salah, menit bukan kelipatan 5, tanggal sudah lewat), 409 (bertabrakan dengan slot lain milik dosen itu).

### DELETE `/availabilities/:id` (dosen)

Menutup slot (status menjadi `closed`), tidak menghapus permanen.
Gagal: 409 jika masih ada reservasi `pending`/`approved` di slot itu.

Status slot sekarang hanya `open` atau `closed`. Status `booked` tidak dipakai lagi.

## 6. Reservasi

### Objek reservasi (dipakai di semua endpoint reservasi)

```json
{
  "id": 1,
  "status": "pending",
  "purpose": "Bimbingan skripsi bab 2",
  "meetingType": "offline",
  "notes": "Membawa draft",
  "createdAt": "2026-12-11 19:15:02.123",
  "updatedAt": "2026-12-11 19:15:02.123",
  "studentId": 4,
  "studentName": "Budi Santoso",
  "studentNumber": "M001",
  "availabilityId": 7,
  "date": "2026-12-15",
  "startTime": "09:20",
  "endTime": "09:40",
  "durationMinutes": 20,
  "windowStart": "09:00",
  "windowEnd": "12:00",
  "lecturerId": 1,
  "lecturerName": "Dr. Andi Pratama",
  "academicTitle": "Dr., M.Kom."
}
```

- `startTime` / `endTime` / `durationMinutes`: jam konsultasi **milik reservasi ini**. Tampilkan ini ke user.
- `windowStart` / `windowEnd`: rentang slot yang dibuka dosen (informasi tambahan).
- `studentId` adalah **id user** mahasiswa (sama dengan `user.id` saat login), bukan `studentId` dari `/auth/me`.

### POST `/reservations` (mahasiswa)

```json
{
  "availabilityId": 7,
  "startTime": "09:20",
  "durationMinutes": 20,
  "purpose": "Bimbingan skripsi bab 2",
  "meetingType": "offline",
  "notes": "opsional"
}
```

- `startTime` dan `durationMinutes` **wajib** diisi.
- `meetingType` hanya `"offline"` atau `"online"`. `notes` boleh dikosongkan.

Response 201: objek reservasi dengan `status: "pending"`.
Gagal: 400 (input salah, di luar rentang slot, waktu sudah lewat), 404 (slot tidak ada),
**409 (waktu bertabrakan dengan reservasi lain atau slot sudah ditutup)**: tampilkan pesan lalu muat ulang slot.

### GET `/reservations/me?status=` (mahasiswa atau dosen)

- Mahasiswa: semua reservasi miliknya.
- Dosen: semua reservasi untuk slot miliknya (inilah daftar "permintaan masuk").
- `status` opsional untuk filter, contoh `?status=pending`.

Response: `{ "data": [ objek reservasi, ... ] }`, urut dari jadwal terbaru.

### GET `/reservations/:id` (pemilik saja)

Objek reservasi ditambah riwayat:

```json
{
  "data": {
    "id": 1, "status": "approved", "...": "field lain sama seperti objek reservasi",
    "logs": [
      { "fromStatus": null, "toStatus": "pending", "note": null, "createdAt": "...", "changedBy": "Budi Santoso" },
      { "fromStatus": "pending", "toStatus": "approved", "note": "Silakan ke ruang dosen", "createdAt": "...", "changedBy": "Dr. Andi Pratama" }
    ]
  }
}
```

### PATCH `/reservations/:id/status` (mahasiswa atau dosen)

Satu-satunya cara mengubah status. Tidak ada endpoint `/approve`, `/reject`, dll.

```json
{ "status": "approved", "note": "opsional, alasan/pesan" }
```

Response 200: objek reservasi yang sudah diperbarui.
Gagal: 409 jika perubahan status tidak diizinkan, atau jika `completed` dikirim sebelum jam mulai konsultasi.

### Selesai lebih awal

Jika dosen menandai `completed` **sebelum** `endTime`:
- `endTime` reservasi dipotong ke waktu sekarang, sehingga durasi yang tercatat sesuai kenyataan.
- Sisa waktunya otomatis muncul lagi di `free` dan bisa dibooking mahasiswa lain.
- Mahasiswa dengan reservasi `approved` berikutnya di hari yang sama mendapat notifikasi bahwa dosen sudah tersedia. Jadwal resminya tidak berubah.

Respons untuk kasus ini berisi field tambahan:

```json
{ "data": { "...": "objek reservasi", "earlyFinish": { "notifiedReservationId": 38, "notifiedStudent": "Citra Lestari" } } }
```

`notifiedStudent` bernilai `null` jika tidak ada mahasiswa berikutnya. Tampilkan sebagai toast, misalnya: *"Selesai. Citra Lestari sudah diberi tahu bahwa Anda tersedia."*

## 7. Aturan tombol berdasarkan role dan status

Backend menolak semua perubahan di luar tabel ini. Frontend cukup menampilkan tombol sesuai tabel.

| Role | Status saat ini | Tombol yang ditampilkan | Body yang dikirim |
|---|---|---|---|
| Mahasiswa | `pending` | Batalkan | `{ "status": "cancelled" }` |
| Mahasiswa | `approved` | Batalkan | `{ "status": "cancelled" }` |
| Dosen | `pending` | Setujui, Tolak | `{ "status": "approved" }` / `{ "status": "rejected" }` |
| Dosen | `approved` | Tandai selesai (hanya setelah jam mulai), Batalkan | `{ "status": "completed" }` / `{ "status": "cancelled" }` |
| Siapa pun | `rejected`, `cancelled`, `completed` | Tidak ada tombol | — |

Label status untuk ditampilkan: `pending` = Menunggu, `approved` = Disetujui, `rejected` = Ditolak, `cancelled` = Dibatalkan, `completed` = Selesai.

## 8. Notifikasi

### GET `/notifications/me` (login)

```json
{ "data": [ { "id": 3, "message": "Reservasi #1 disetujui oleh Dr. Andi Pratama", "isRead": false, "createdAt": "..." } ] }
```

### PATCH `/notifications/:id/read` (login)

Tanpa body. Response: objek notifikasi dengan `isRead: true`.

## 9. Restore database untuk developer frontend

File `database/dosen_reservation.sql` berisi skema dan data demo.

1. Pasang PostgreSQL (versi 18, sama dengan laptop backend).
2. Di pgAdmin, buat database baru bernama `dosen_reservation` (kosong).
3. Dari folder root repo, jalankan di PowerShell (sesuaikan angka `18` dengan versi yang terpasang):
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d dosen_reservation -f database\dosen_reservation.sql
   ```
   Jangan memakai Query Tool pgAdmin untuk file ini: file dump berisi perintah khusus `psql` yang tidak dikenali Query Tool.

Database bisa kosong. Buat akun lewat halaman Daftar; untuk akun dosen, minta kode pendaftaran ke developer backend.

## 10. Halaman yang disarankan (cakupan minimum untuk demo)

**Umum**
- Login dan Daftar (mahasiswa atau dosen dengan kode pendaftaran)
- Redirect berdasarkan `user.role` setelah login; tombol Logout menghapus token

**Mahasiswa**
1. Daftar dosen (`GET /lecturers`)
2. Detail dosen + slot tersedia + form booking (pilih durasi, lalu jam mulai dari `free`) (`GET /lecturers/:id`, `GET /lecturers/:id/availabilities`, `POST /reservations`)
3. Reservasi saya + tombol Batalkan (`GET /reservations/me`, `PATCH /reservations/:id/status`)

**Dosen**
1. Permintaan masuk + tombol Setujui/Tolak/Selesai (`GET /reservations/me`, `PATCH /reservations/:id/status`)
2. Kelola slot: daftar, tambah, tutup (`GET /availabilities/me`, `POST /availabilities`, `DELETE /availabilities/:id`)

**Opsional:** halaman detail reservasi dengan riwayat (`logs`), daftar notifikasi.

## 11. Saran implementasi

- Buat satu fungsi pembungkus `api(path, options)` yang otomatis menambah base URL, header `Content-Type: application/json`, dan header `Authorization` dari token; jika respons 401, hapus token dan arahkan ke login; jika respons tidak `ok`, lempar `error.message`.
- Simpan base URL di `.env` Vite: `VITE_API_URL=http://localhost:5000/api`, akses dengan `import.meta.env.VITE_API_URL`.
- Setelah aksi yang mengubah data (booking, approve, cancel), muat ulang daftar yang terkait.
- Jangan pernah mengirim `studentId`, `lecturerId`, atau `role` di body. Backend mengambil identitas dari token.
