const express = require('express');
const { pool } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate } = require('../auth');
const { SLOT_COLUMNS, attachRanges } = require('../slots');

const router = express.Router();
router.use(authenticate);

const LECTURER_COLUMNS = `
  l.id, l."userId", u.name, u.email, l."lecturerNumber", l.faculty,
  l."studyProgram", l."academicTitle", l.bio`;

// GET /api/lecturers?search=kata -> dicocokkan ke nama, fakultas, atau program studi
router.get('/', async (req, res) => {
  const search = req.query.search ? `%${req.query.search}%` : null;
  const { rows } = await pool.query(
    `SELECT ${LECTURER_COLUMNS}
       FROM "Lecturer" l JOIN "User" u ON u.id = l."userId"
      WHERE u.status = 'active'
        AND ($1::text IS NULL OR u.name ILIKE $1 OR l.faculty ILIKE $1 OR l."studyProgram" ILIKE $1)
      ORDER BY u.name`,
    [search]
  );
  res.json({ data: rows });
});

// GET /api/lecturers/:id
router.get('/:id', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${LECTURER_COLUMNS} FROM "Lecturer" l JOIN "User" u ON u.id = l."userId" WHERE l.id = $1`,
    [parseId(req.params.id)]
  );
  if (!rows[0]) throw new HttpError(404, 'Dosen tidak ditemukan');
  res.json({ data: rows[0] });
});

// GET /api/lecturers/:id/availabilities
// Slot dosen yang masih punya waktu kosong, lengkap dengan rentang "free" dan "booked".
router.get('/:id/availabilities', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${SLOT_COLUMNS}
       FROM "Availability" a
      WHERE a."lecturerId" = $1
        AND a.status = 'open'
        AND (a.date::date + a."endTime"::time) > LOCALTIMESTAMP
      ORDER BY a.date, a."startTime"`,
    [parseId(req.params.id)]
  );
  const slots = await attachRanges(pool, rows);
  res.json({ data: slots.filter((s) => s.free.length > 0) });
});

module.exports = router;
