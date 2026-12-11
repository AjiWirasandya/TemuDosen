const express = require('express');
const { pool } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate, authorize } = require('../auth');
const { TIME_RE, STEP_MINUTES, MIN_DURATION, toMinutes } = require('../schedule');
const { SLOT_COLUMNS, attachRanges } = require('../slots');

const router = express.Router();
router.use(authenticate, authorize('lecturer'));

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/availabilities/me — semua slot milik dosen yang login, dengan rentang booked/free
router.get('/me', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${SLOT_COLUMNS} FROM "Availability" a WHERE a."lecturerId" = $1 ORDER BY a.date DESC, a."startTime"`,
    [req.user.lecturerId]
  );
  res.json({ data: await attachRanges(pool, rows) });
});

// POST /api/availabilities  body: { date: "2026-12-15", startTime: "09:00", endTime: "12:00" }
// Satu slot = satu rentang waktu. Mahasiswa memilih jam dan durasi di dalamnya.
router.post('/', async (req, res) => {
  const { date, startTime, endTime } = req.body || {};
  if (!DATE_RE.test(date || '')) throw new HttpError(400, 'date harus berformat YYYY-MM-DD');
  if (!TIME_RE.test(startTime || '') || !TIME_RE.test(endTime || '')) {
    throw new HttpError(400, 'startTime dan endTime harus berformat HH:MM');
  }
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start % STEP_MINUTES !== 0 || end % STEP_MINUTES !== 0) {
    throw new HttpError(400, `Menit pada startTime dan endTime harus kelipatan ${STEP_MINUTES}`);
  }
  if (end - start < MIN_DURATION) {
    throw new HttpError(400, `Slot minimal ${MIN_DURATION} menit dan startTime harus lebih awal dari endTime`);
  }
  if (!req.user.lecturerId) throw new HttpError(403, 'Profil dosen tidak ditemukan untuk akun ini');

  const { rows: check } = await pool.query(
    `SELECT ($1::date + $2::time) > LOCALTIMESTAMP AS "isFuture",
            EXISTS (
              SELECT 1 FROM "Availability"
               WHERE "lecturerId" = $4 AND date::date = $1::date AND status <> 'closed'
                 AND "startTime"::time < $3::time AND "endTime"::time > $2::time
            ) AS overlaps`,
    [date, startTime, endTime, req.user.lecturerId]
  );
  if (!check[0].isFuture) throw new HttpError(400, 'Slot harus di masa depan');
  if (check[0].overlaps) throw new HttpError(409, 'Slot bertabrakan dengan slot Anda yang lain');

  const { rows } = await pool.query(
    `INSERT INTO "Availability" ("lecturerId", date, "startTime", "endTime")
     VALUES ($1, $2::date, $3, $4)
     RETURNING id`,
    [req.user.lecturerId, date, startTime, endTime]
  );
  const { rows: slot } = await pool.query(`SELECT ${SLOT_COLUMNS} FROM "Availability" a WHERE a.id = $1`, [rows[0].id]);
  res.status(201).json({ data: (await attachRanges(pool, slot))[0] });
});

// DELETE /api/availabilities/:id — menutup slot (status 'closed').
// Slot tidak dihapus permanen supaya riwayat reservasi lama tetap utuh.
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await pool.query(
    `SELECT a.status,
            EXISTS (SELECT 1 FROM "Reservation" r
                     WHERE r."availabilityId" = a.id AND r.status IN ('pending', 'approved')) AS "hasActive"
       FROM "Availability" a
      WHERE a.id = $1 AND a."lecturerId" = $2`,
    [id, req.user.lecturerId]
  );
  if (!rows[0]) throw new HttpError(404, 'Slot tidak ditemukan');
  if (rows[0].status === 'closed') throw new HttpError(409, 'Slot sudah ditutup');
  if (rows[0].hasActive) {
    throw new HttpError(409, 'Masih ada reservasi aktif di slot ini; tolak atau batalkan dulu');
  }

  await pool.query(`UPDATE "Availability" SET status = 'closed' WHERE id = $1`, [id]);
  const { rows: slot } = await pool.query(`SELECT ${SLOT_COLUMNS} FROM "Availability" a WHERE a.id = $1`, [id]);
  res.json({ data: (await attachRanges(pool, slot))[0] });
});

module.exports = router;
