const express = require('express');
const { pool } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate } = require('../auth');

const router = express.Router();
router.use(authenticate);

const LECTURER_COLUMNS = `
  l.id, l."userId", u.name, u.email, l."lecturerNumber", l.department,
  l."studyProgram", l."academicTitle", l.bio`;

// GET /api/lecturers?search=nama
router.get('/', async (req, res) => {
  const search = req.query.search ? `%${req.query.search}%` : null;
  const { rows } = await pool.query(
    `SELECT ${LECTURER_COLUMNS}
       FROM "Lecturer" l JOIN "User" u ON u.id = l."userId"
      WHERE u.status = 'active'
        AND ($1::text IS NULL OR u.name ILIKE $1 OR l.department ILIKE $1)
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

// GET /api/lecturers/:id/availabilities — slot mendatang yang masih bisa dibooking
router.get('/:id/availabilities', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, "lecturerId", to_char(date, 'YYYY-MM-DD') AS date, "startTime", "endTime", status
       FROM "Availability"
      WHERE "lecturerId" = $1
        AND status = 'open'
        AND (date::date + "startTime"::time) > LOCALTIMESTAMP
      ORDER BY date, "startTime"`,
    [parseId(req.params.id)]
  );
  res.json({ data: rows });
});

module.exports = router;
