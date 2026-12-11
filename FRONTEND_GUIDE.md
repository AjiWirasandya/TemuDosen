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
3. Salin `backend/.env.example` menjadi `backend/.env`, isi password PostgreSQL-mu dan `JWT_SECRET` (string acak apa saja).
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

### POST `/auth/register` (publik, hanya mahasiswa)

Request (semua wajib):
```json
{
  "name": "Mahasiswa Baru",
  "email": "baru@kampus.ac.id",
  "password": "minimal6",
  "studentNumber": "M003",
  "department": "Informatika",
  "studyProgram": "Teknik Informatika",
  "academicYear": 2024
}
```

Response 201: sama persis dengan login (langsung dapat token).
Gagal: 400 (field kurang / email tidak valid / password < 6), 409 (email atau NIM sudah terdaftar).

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

### GET `/lecturers?search=` (login)

`search` opsional, mencari di nama dan departemen.

```json
{
  "data": [
    {
      "id": 1, "userId": 1, "name": "Dr. Andi Pratama", "email": "dosen1@kampus.ac.id",
      "lecturerNumber": "D001", "department": "Informatika",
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

Hanya slot **mendatang** yang masih `open` (bisa dibooking).

```json
{
  "data": [
    { "id": 7, "lecturerId": 1, "date": "2026-12-15", "startTime": "09:00", "endTime": "10:00", "status": "open" }
  ]
}
```

### GET `/availabilities/me` (dosen)

Semua slot milik dosen yang login, termasuk yang `booked` dan `closed`. Bentuk item sama seperti di atas.

### POST `/availabilities` (dosen)

```json
{ "date": "2026-12-15", "startTime": "09:00", "endTime": "10:00" }
```

Response 201: satu objek slot.
Gagal: 400 (format salah, jam mulai ≥ jam selesai, tanggal sudah lewat), 409 (bertabrakan dengan slot lain milik dosen itu).

Rekomendasi UI: `<input type="date">` dan `<input type="time">` sudah menghasilkan format yang benar.

### DELETE `/availabilities/:id` (dosen)

Menutup slot (status menjadi `closed`), tidak menghapus permanen.
Gagal: 409 jika slot sudah dibooking (tolak/batalkan reservasinya dulu).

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
  "startTime": "09:00",
  "endTime": "10:00",
  "lecturerId": 1,
  "lecturerName": "Dr. Andi Pratama",
  "academicTitle": "Dr., M.Kom."
}
```

Catatan: `studentId` di sini adalah **id user** mahasiswa (sama dengan `user.id` saat login), bukan `studentId` dari `/auth/me`.

### POST `/reservations` (mahasiswa)

```json
{ "availabilityId": 7, "purpose": "Bimbingan skripsi bab 2", "meetingType": "offline", "notes": "opsional" }
```

`meetingType` hanya `"offline"` atau `"online"`. `notes` boleh dikosongkan.
Response 201: objek reservasi dengan `status: "pending"`.
Gagal: 400 (purpose kosong, meetingType salah, slot sudah lewat), 404 (slot tidak ada),
**409 (slot sudah dibooking orang lain)**: tampilkan pesan lalu muat ulang daftar slot.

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
Gagal: 409 jika perubahan status tidak diizinkan.

## 7. Aturan tombol berdasarkan role dan status

Backend menolak semua perubahan di luar tabel ini. Frontend cukup menampilkan tombol sesuai tabel.

| Role | Status saat ini | Tombol yang ditampilkan | Body yang dikirim |
|---|---|---|---|
| Mahasiswa | `pending` | Batalkan | `{ "status": "cancelled" }` |
| Mahasiswa | `approved` | Batalkan | `{ "status": "cancelled" }` |
| Dosen | `pending` | Setujui, Tolak | `{ "status": "approved" }` / `{ "status": "rejected" }` |
| Dosen | `approved` | Tandai selesai, Batalkan | `{ "status": "completed" }` / `{ "status": "cancelled" }` |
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

Akun demo: mahasiswa `mhs1@kampus.ac.id` / `mhs123`. Minta password akun dosen ke developer backend.

## 10. Halaman yang disarankan (cakupan minimum untuk demo)

**Umum**
- Login (dan Register mahasiswa jika sempat)
- Redirect berdasarkan `user.role` setelah login; tombol Logout menghapus token

**Mahasiswa**
1. Daftar dosen (`GET /lecturers`)
2. Detail dosen + slot tersedia + form booking (`GET /lecturers/:id`, `GET /lecturers/:id/availabilities`, `POST /reservations`)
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
