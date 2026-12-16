-- Migrasi 003: kolom "department" diganti nama menjadi "faculty" (Fakultas).
-- Jalankan SEKALI, setelah 002. Aman jika tidak sengaja dijalankan dua kali:
-- kolom hanya diganti nama jika masih bernama "department".
-- Isi data tidak berubah; nilai lama (mis. "Informatika") tetap seperti semula.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'Lecturer' AND column_name = 'department'
  ) THEN
    ALTER TABLE "Lecturer" RENAME COLUMN department TO faculty;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'Student' AND column_name = 'department'
  ) THEN
    ALTER TABLE "Student" RENAME COLUMN department TO faculty;
  END IF;
END $$;

COMMIT;

-- Cek hasilnya (harus muncul 2 baris, keduanya "faculty"):
-- SELECT table_name, column_name FROM information_schema.columns
--  WHERE table_schema = 'public' AND column_name IN ('department', 'faculty');
