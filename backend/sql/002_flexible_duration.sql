-- Migrasi 002: durasi konsultasi fleksibel di dalam satu slot.
-- Jalankan SEKALI, setelah 001. Seluruh isi berjalan dalam satu transaksi:
-- jika ada yang gagal, database kembali seperti semula.
--
-- Perubahan model:
--   * "Availability" sekarang adalah RENTANG WAKTU yang dibuka dosen (mis. 09:00–12:00).
--   * Setiap "Reservation" punya jam mulai dan selesai sendiri ("startAt", "endAt")
--     di dalam rentang itu. Beberapa mahasiswa bisa booking di satu rentang
--     selama waktunya tidak bertabrakan.
--   * Status 'booked' pada "Availability" tidak dipakai lagi: terisi atau tidaknya
--     waktu dihitung dari reservasi. Status yang dipakai: 'open' dan 'closed'.

BEGIN;

-- Dibutuhkan agar kolom integer bisa dipakai di exclusion constraint (bawaan PostgreSQL).
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Reservation"
  ADD COLUMN IF NOT EXISTS "startAt" timestamp(3) without time zone,
  ADD COLUMN IF NOT EXISTS "endAt"   timestamp(3) without time zone;

-- Reservasi lama menempati seluruh slot-nya.
UPDATE "Reservation" r
   SET "startAt" = a.date::date + a."startTime"::time,
       "endAt"   = a.date::date + a."endTime"::time
  FROM "Availability" a
 WHERE a.id = r."availabilityId" AND r."startAt" IS NULL;

ALTER TABLE "Reservation"
  ALTER COLUMN "startAt" SET NOT NULL,
  ALTER COLUMN "endAt"   SET NOT NULL;

ALTER TABLE "Reservation" DROP CONSTRAINT IF EXISTS "Reservation_time_check";
ALTER TABLE "Reservation"
  ADD CONSTRAINT "Reservation_time_check" CHECK ("endAt" > "startAt");

-- Aturan lama "satu slot = satu reservasi aktif" diganti aturan baru di bawah.
DROP INDEX IF EXISTS "Reservation_active_slot_key";

-- Pengaman terakhir di database: dalam satu slot, dua reservasi aktif
-- (pending/approved) tidak boleh punya waktu yang tumpang tindih.
ALTER TABLE "Reservation" DROP CONSTRAINT IF EXISTS "Reservation_no_overlap";
ALTER TABLE "Reservation"
  ADD CONSTRAINT "Reservation_no_overlap"
  EXCLUDE USING gist (
    "availabilityId" WITH =,
    tsrange("startAt", "endAt") WITH &&
  ) WHERE (status IN ('pending', 'approved'));

CREATE INDEX IF NOT EXISTS "Reservation_startAt_idx" ON "Reservation" ("startAt");

UPDATE "Availability" SET status = 'open' WHERE status = 'booked';

COMMIT;
