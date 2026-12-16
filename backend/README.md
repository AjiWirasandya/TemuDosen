# Dosen Reservation — Backend

Node.js + Express + PostgreSQL (library `pg`, tanpa ORM).

## Setup (sekali saja)

1. Salin isi folder ini ke folder `backend` proyekmu.
2. `npm install`
3. Salin `.env.example` menjadi `.env`, lalu isi password PostgreSQL, `JWT_SECRET`, dan `LECTURER_REGISTRATION_CODE`
   (kode yang harus dimasukkan dosen saat mendaftar; kosongkan untuk menutup pendaftaran dosen).
4. Jalankan migrasi berurutan di Query Tool pgAdmin (buka file dengan ikon folder, lalu F5):
   `sql/001_active_reservation_index.sql`, lalu `sql/002_flexible_duration.sql`,
   lalu `sql/003_department_to_faculty.sql`.
5. Jika password di tabel `"User"` masih plaintext: `npm run hash-passwords`
   (login tetap memakai password lama).
6. `npm run dev` → `API berjalan di http://localhost:5000`

## Endpoint

Semua endpoint selain `health`, `login`, dan `register` butuh header `Authorization: Bearer <token>`.

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/health` | Publik | Cek server + koneksi DB |
| POST | `/api/auth/register` | Publik | Daftar mahasiswa (`role: "student"`) atau dosen (`role: "lecturer"` + `registrationCode`) |
| POST | `/api/auth/login` | Publik | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | Login | Data user yang login |
| GET | `/api/lecturers?search=` | Login | Daftar dosen |
| GET | `/api/lecturers/:id` | Login | Detail dosen |
| GET | `/api/lecturers/:id/availabilities` | Login | Slot mendatang yang masih punya waktu kosong, dengan `booked` dan `free` |
| GET | `/api/availabilities/me` | Dosen | Semua slot milik dosen |
| POST | `/api/availabilities` | Dosen | Buka rentang: `{ date: "YYYY-MM-DD", startTime: "HH:MM", endTime: "HH:MM" }` |
| DELETE | `/api/availabilities/:id` | Dosen | Menutup slot (status `closed`) |
| POST | `/api/reservations` | Mahasiswa | `{ availabilityId, startTime?, durationMinutes?, purpose, meetingType, notes? }` |
| GET | `/api/reservations/me?status=` | Mahasiswa/Dosen | Mahasiswa: miliknya. Dosen: permintaan untuk slotnya |
| GET | `/api/reservations/:id` | Pemilik | Detail + riwayat status |
| PATCH | `/api/reservations/:id/status` | Mahasiswa/Dosen | `{ status, note? }` |
| GET | `/api/notifications/me` | Login | 50 notifikasi terbaru |
| PATCH | `/api/notifications/:id/read` | Login | Tandai sudah dibaca |

## Format respons

- Sukses: `{ "data": ... }`
- Gagal: `{ "error": { "message": "..." } }`

Kode status: 400 input salah, 401 belum login/token salah, 403 role tidak berhak,
404 tidak ditemukan (termasuk data milik orang lain), 409 bentrok (slot sudah dibooking,
transisi status tidak sah).

## Aturan status reservasi

| Role | Dari | Ke |
|---|---|---|
| Mahasiswa | pending, approved | cancelled |
| Dosen | pending | approved, rejected |
| Dosen | approved | completed, cancelled |

- Slot adalah **rentang waktu** (mis. 09:00–12:00). Mahasiswa memilih jam mulai (kelipatan 5 menit)
  dan durasi (minimal 10 menit) di dalamnya. `startTime` dan `durationMinutes` wajib diisi.
- Dua reservasi `pending`/`approved` di satu slot tidak boleh tumpang tindih. Dijaga dua lapis:
  baris slot dikunci selama booking (`FOR UPDATE`), dan exclusion constraint `Reservation_no_overlap` di database.
- Reject/cancel otomatis membebaskan waktunya.
- `completed` hanya bisa setelah jam mulai. Jika selesai sebelum jam selesai, `endAt` dipotong ke waktu
  sekarang (sisa waktu bisa dibooking lagi) dan mahasiswa `approved` berikutnya di hari itu diberi notifikasi.
- Setiap perubahan status dicatat di `ReservationLog` dan membuat `Notification` untuk pihak lain.

## Catatan skema

- `Reservation.studentId` mengacu ke `User.id`, bukan `Student.id`.
- `Availability.startTime`/`endTime` disimpan sebagai teks `HH:MM`; `Reservation.startAt`/`endAt` (migrasi 002) bertipe timestamp.
- Status `Availability` yang dipakai hanya `open` dan `closed`.
- Fungsi `set_updated_at()` di database tidak dipakai (tidak terpasang sebagai trigger,
  dan merujuk kolom `updated_at` yang tidak ada). Backend mengisi `updatedAt` sendiri.
