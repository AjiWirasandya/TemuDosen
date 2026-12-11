const express = require('express');
const { pool, withTransaction } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate, authorize } = require('../auth');

const router = express.Router();
router.use(authenticate);

const MEETING_TYPES = ['offline', 'online'];

// Transisi status yang diizinkan, per role.
// Semua transisi lain (mis. rejected -> completed) ditolak.
const TRANSITIONS = {
  student: {
    pending: ['cancelled'],
    approved: ['cancelled'],
  },
  lecturer: {
    pending: ['approved', 'rejected'],
    approved: ['completed', 'cancelled'],
  },
};

const STATUS_LABEL = {
  approved: 'disetujui',
  rejected: 'ditolak',
  cancelled: 'dibatalkan',
  completed: 'ditandai selesai',
};

const RESERVATION_SELECT = `
  SELECT r.id, r.status, r.purpose, r."meetingType", r.notes, r."createdAt", r."updatedAt",
         r."studentId", su.name AS "studentName", s."studentNumber",
         a.id AS "availabilityId", to_char(a.date, 'YYYY-MM-DD') AS date, a."startTime", a."endTime",
         l.id AS "lecturerId", lu.name AS "lecturerName", l."academicTitle"
    FROM "Reservation" r
    JOIN "User" su ON su.id = r."studentId"
    LEFT JOIN "Student" s ON s."userId" = su.id
    JOIN "Availability" a ON a.id = r."availabilityId"
    JOIN "Lecturer" l ON l.id = a."lecturerId"
    JOIN "User" lu ON lu.id = l."userId"`;

async function addLogAndNotify(client, { reservationId, actorId, fromStatus, toStatus, note, notifyUserId, message }) {
  await client.query(
    `INSERT INTO "ReservationLog" ("reservationId", "changedById", "fromStatus", "toStatus", note)
     VALUES ($1, $2, $3, $4, $5)`,
    [reservationId, actorId, fromStatus, toStatus, note || null]
  );
  await client.query(`INSERT INTO "Notification" ("userId", message) VALUES ($1, $2)`, [notifyUserId, message]);
}

// POST /api/reservations  body: { availabilityId, purpose, meetingType: "offline"|"online", notes? }
router.post('/', authorize('student'), async (req, res) => {
  const { availabilityId, purpose, meetingType, notes } = req.body || {};
  const slotId = parseId(availabilityId);
  if (!purpose || !String(purpose).trim()) throw new HttpError(400, 'purpose wajib diisi');
  if (!MEETING_TYPES.includes(meetingType)) throw new HttpError(400, 'meetingType harus "offline" atau "online"');

  const reservation = await withTransaction(async (client) => {
    // Klaim slot secara atomik: hanya berhasil jika slot masih 'open' dan belum lewat.
    // Jika dua mahasiswa booking bersamaan, request kedua akan menunggu lalu mendapat 0 baris.
    const { rows: claimed } = await client.query(
      `UPDATE "Availability" a SET status = 'booked'
        WHERE a.id = $1 AND a.status = 'open'
          AND (a.date::date + a."startTime"::time) > LOCALTIMESTAMP
        RETURNING a.id, (SELECT "userId" FROM "Lecturer" WHERE id = a."lecturerId") AS "lecturerUserId"`,
      [slotId]
    );

    if (!claimed[0]) {
      const { rows } = await client.query(
        `SELECT status, (date::date + "startTime"::time) > LOCALTIMESTAMP AS "isFuture"
           FROM "Availability" WHERE id = $1`,
        [slotId]
      );
      if (!rows[0]) throw new HttpError(404, 'Slot tidak ditemukan');
      if (!rows[0].isFuture) throw new HttpError(400, 'Slot sudah lewat');
      throw new HttpError(409, 'Slot sudah dibooking atau ditutup');
    }

    const { rows } = await client.query(
      `INSERT INTO "Reservation" ("studentId", "availabilityId", purpose, "meetingType", notes, "updatedAt")
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id`,
      [req.user.id, slotId, String(purpose).trim(), meetingType, notes || null]
    );

    await addLogAndNotify(client, {
      reservationId: rows[0].id,
      actorId: req.user.id,
      fromStatus: null,
      toStatus: 'pending',
      notifyUserId: claimed[0].lecturerUserId,
      message: `Permintaan konsultasi baru dari ${req.user.name}`,
    });
    return rows[0];
  });

  const { rows } = await pool.query(`${RESERVATION_SELECT} WHERE r.id = $1`, [reservation.id]);
  res.status(201).json({ data: rows[0] });
});

// GET /api/reservations/me?status=pending
// Mahasiswa: reservasi miliknya. Dosen: permintaan untuk slot miliknya.
router.get('/me', authorize('student', 'lecturer'), async (req, res) => {
  const isStudent = req.user.role === 'student';
  const ownerFilter = isStudent ? 'r."studentId" = $1' : 'a."lecturerId" = $1';
  const ownerId = isStudent ? req.user.id : req.user.lecturerId;
  const status = req.query.status || null;

  const { rows } = await pool.query(
    `${RESERVATION_SELECT}
      WHERE ${ownerFilter} AND ($2::text IS NULL OR r.status::text = $2)
      ORDER BY a.date DESC, a."startTime" DESC`,
    [ownerId, status]
  );
  res.json({ data: rows });
});

// Ambil reservasi + pastikan user berhak melihatnya. Selain pemilik, dianggap tidak ada (404).
async function getAuthorizedReservation(client, id, user, lock = false) {
  const { rows } = await client.query(
    `SELECT r.id, r.status, r."studentId", r."availabilityId", a."lecturerId", l."userId" AS "lecturerUserId"
       FROM "Reservation" r
       JOIN "Availability" a ON a.id = r."availabilityId"
       JOIN "Lecturer" l ON l.id = a."lecturerId"
      WHERE r.id = $1
      ${lock ? 'FOR UPDATE OF r' : ''}`,
    [id]
  );
  const r = rows[0];
  const allowed =
    r &&
    ((user.role === 'student' && r.studentId === user.id) ||
      (user.role === 'lecturer' && r.lecturerId === user.lecturerId));
  if (!allowed) throw new HttpError(404, 'Reservasi tidak ditemukan');
  return r;
}

// GET /api/reservations/:id — detail + riwayat status
router.get('/:id', authorize('student', 'lecturer'), async (req, res) => {
  const id = parseId(req.params.id);
  await getAuthorizedReservation(pool, id, req.user);

  const { rows } = await pool.query(`${RESERVATION_SELECT} WHERE r.id = $1`, [id]);
  const { rows: logs } = await pool.query(
    `SELECT lg."fromStatus", lg."toStatus", lg.note, lg."createdAt", u.name AS "changedBy"
       FROM "ReservationLog" lg JOIN "User" u ON u.id = lg."changedById"
      WHERE lg."reservationId" = $1 ORDER BY lg."createdAt", lg.id`,
    [id]
  );
  res.json({ data: { ...rows[0], logs } });
});

// PATCH /api/reservations/:id/status  body: { status: "approved"|"rejected"|"cancelled"|"completed", note? }
router.patch('/:id/status', authorize('student', 'lecturer'), async (req, res) => {
  const id = parseId(req.params.id);
  const { status: toStatus, note } = req.body || {};
  if (!STATUS_LABEL[toStatus]) {
    throw new HttpError(400, 'status harus salah satu dari: approved, rejected, cancelled, completed');
  }

  await withTransaction(async (client) => {
    const r = await getAuthorizedReservation(client, id, req.user, true);
    const allowed = TRANSITIONS[req.user.role][r.status] || [];
    if (!allowed.includes(toStatus)) {
      throw new HttpError(409, `Tidak bisa mengubah status dari "${r.status}" ke "${toStatus}"`);
    }

    await client.query(`UPDATE "Reservation" SET status = $1, "updatedAt" = NOW() WHERE id = $2`, [toStatus, id]);

    // Reservasi ditolak/dibatalkan: slot dibuka kembali supaya bisa dibooking lagi.
    if (toStatus === 'rejected' || toStatus === 'cancelled') {
      await client.query(`UPDATE "Availability" SET status = 'open' WHERE id = $1 AND status = 'booked'`, [
        r.availabilityId,
      ]);
    }

    const notifyUserId = req.user.role === 'student' ? r.lecturerUserId : r.studentId;
    await addLogAndNotify(client, {
      reservationId: id,
      actorId: req.user.id,
      fromStatus: r.status,
      toStatus,
      note,
      notifyUserId,
      message: `Reservasi #${id} ${STATUS_LABEL[toStatus]} oleh ${req.user.name}`,
    });
  });

  const { rows } = await pool.query(`${RESERVATION_SELECT} WHERE r.id = $1`, [id]);
  res.json({ data: rows[0] });
});

module.exports = router;
