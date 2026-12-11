# Dosen Reservation — Backend

Node.js + Express + PostgreSQL (library `pg`, tanpa ORM).

## Setup (sekali saja)

1. Salin isi folder ini ke folder `backend` proyekmu.
2. `npm install`
3. Salin `.env.example` menjadi `.env`, lalu isi password PostgreSQL dan `JWT_SECRET`.
4. Buka `sql/001_active_reservation_index.sql` di Query Tool pgAdmin dan jalankan.
5. Jika password di tabel `"User"` masih plaintext: `npm run hash-passwords`
   (login tetap memakai password lama).
6. `npm run dev` → `API berjalan di http://localhost:5000`

## Endpoint

Semua endpoint selain `health`, `login`, dan `register` butuh header `Authorization: Bearer <token>`.

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/health` | Publik | Cek server + koneksi DB |
| POST | `/api/auth/register` | Publik | Daftar mahasiswa |
| POST | `/api/auth/login` | Publik | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | Login | Data user yang login |
| GET | `/api/lecturers?search=` | Login | Daftar dosen |
| GET | `/api/lecturers/:id` | Login | Detail dosen |
| GET | `/api/lecturers/:id/availabilities` | Login | Slot mendatang yang masih `open` |
| GET | `/api/availabilities/me` | Dosen | Semua slot milik dosen |
| POST | `/api/availabilities` | Dosen | `{ date: "YYYY-MM-DD", startTime: "HH:MM", endTime: "HH:MM" }` |
| DELETE | `/api/availabilities/:id` | Dosen | Menutup slot (status `closed`) |
| POST | `/api/reservations` | Mahasiswa | `{ availabilityId, purpose, meetingType: "offline"\|"online", notes? }` |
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

- Booking mengubah slot menjadi `booked`. Reject/cancel membuka slot kembali (`open`).
- Setiap perubahan status dicatat di `ReservationLog` dan membuat `Notification` untuk pihak lain.
- Booking serentak ke slot yang sama: hanya satu yang berhasil, sisanya 409
  (klaim slot atomik + unique index sebagai pengaman terakhir).

## Catatan skema

- `Reservation.studentId` mengacu ke `User.id`, bukan `Student.id`.
- `startTime`/`endTime` disimpan sebagai teks `HH:MM`.
- Fungsi `set_updated_at()` di database tidak dipakai (tidak terpasang sebagai trigger,
  dan merujuk kolom `updated_at` yang tidak ada). Backend mengisi `updatedAt` sendiri.
