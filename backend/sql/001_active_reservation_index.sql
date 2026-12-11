-- Jalankan SEKALI di database dosen_reservation (Query Tool pgAdmin).
-- Aman dijalankan ulang.

-- 1) Cek dulu: apakah ada slot yang punya lebih dari satu reservasi aktif?
--    Jika query ini mengembalikan baris, perbaiki datanya dulu (ubah salah satu jadi 'cancelled').
SELECT "availabilityId", COUNT(*) AS aktif
  FROM "Reservation"
 WHERE status IN ('pending', 'approved')
 GROUP BY "availabilityId"
HAVING COUNT(*) > 1;

-- 2) Pengaman terakhir di level database: satu slot hanya boleh punya
--    satu reservasi berstatus pending/approved.
CREATE UNIQUE INDEX IF NOT EXISTS "Reservation_active_slot_key"
    ON "Reservation" ("availabilityId")
 WHERE status IN ('pending', 'approved');

-- 3) Samakan status slot dengan data reservasi yang sudah ada (data seed).
UPDATE "Availability" a SET status = 'booked'
 WHERE a.status = 'open'
   AND EXISTS (SELECT 1 FROM "Reservation" r
                WHERE r."availabilityId" = a.id AND r.status IN ('pending', 'approved', 'completed'));
