const express = require('express');
const { pool } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate, authorize } = require('../auth');

const router = express.Router();
router.use(authenticate, authorize('lecturer'));

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/; // HH:MM, 24 jam

const SLOT_COLUMNS = `id, "lecturerId", to_char(date, 'YYYY-MM-DD') AS date, "startTime", "endTime", status`;

// GET /api/availabilities/me — semua slot milik dosen yang login (termasuk booked/closed)
router.get('/me', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${SLOT_COLUMNS} FROM "Availability" WHERE "lecturerId" = $1 ORDER BY date DESC, "startTime"`,
    [req.user.lecturerId]
  );
  res.json({ data: rows });
});

// POST /api/availabilities  body: { date: "2026-12-15", startTime: "09:00", endTime: "10:00" }
router.post('/', async (req, res) => {
  const { date, startTime, endTime } = req.body || {};
  if (!DATE_RE.test(date || '')) throw new HttpError(400, 'date harus berformat YYYY-MM-DD');
  if (!TIME_RE.test(startTime || '') || !TIME_RE.test(endTime || '')) {
    throw new HttpError(400, 'startTime dan endTime harus berformat HH:MM');
  }
  if (startTime >= endTime) throw new HttpError(400, 'startTime harus lebih awal dari endTime');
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
     RETURNING ${SLOT_COLUMNS}`,
    [req.user.lecturerId, date, startTime, endTime]
  );
  res.status(201).json({ data: rows[0] });
});

// DELETE /api/availabilities/:id — menutup slot (status 'closed').
// Slot tidak dihapus permanen supaya riwayat reservasi lama tetap utuh.
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await pool.query(
    `UPDATE "Availability" SET status = 'closed'
      WHERE id = $1 AND "lecturerId" = $2 AND status = 'open'
      RETURNING ${SLOT_COLUMNS}`,
    [id, req.user.lecturerId]
  );
  if (rows[0]) return res.json({ data: rows[0] });

  const { rows: existing } = await pool.query(
    `SELECT status FROM "Availability" WHERE id = $1 AND "lecturerId" = $2`,
    [id, req.user.lecturerId]
  );
  if (!existing[0]) throw new HttpError(404, 'Slot tidak ditemukan');
  if (existing[0].status === 'booked') throw new HttpError(409, 'Slot sudah dibooking; tolak atau batalkan reservasinya dulu');
  throw new HttpError(409, 'Slot sudah ditutup');
});

module.exports = router;
