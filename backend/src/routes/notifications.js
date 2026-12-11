const express = require('express');
const { pool } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate } = require('../auth');

const router = express.Router();
router.use(authenticate);

// GET /api/notifications/me
router.get('/me', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, message, "isRead", "createdAt" FROM "Notification"
      WHERE "userId" = $1 ORDER BY "createdAt" DESC, id DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({ data: rows });
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE "Notification" SET "isRead" = true WHERE id = $1 AND "userId" = $2
     RETURNING id, message, "isRead", "createdAt"`,
    [parseId(req.params.id), req.user.id]
  );
  if (!rows[0]) throw new HttpError(404, 'Notifikasi tidak ditemukan');
  res.json({ data: rows[0] });
});

module.exports = router;
