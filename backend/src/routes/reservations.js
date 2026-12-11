const express = require('express');
const { pool, withTransaction } = require('../db');
const { HttpError, parseId } = require('../errors');
const { authenticate, authorize } = require('../auth');
const { TIME_RE, STEP_MINUTES, MIN_DURATION, toMinutes, toHHMM } = require('../schedule');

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

// startTime/endTime = jam konsultasi milik reservasi ini.
// windowStart/windowEnd = rentang slot yang dibuka dosen.
const RESERVATION_SELECT = `
  SELECT r.id, r.status, r.purpose, r."meetingType", r.notes, r."createdAt", r."updatedAt",
         r."studentId", su.name AS "studentName", s."studentNumber",
         a.id AS "availabilityId",
         to_char(r."startAt", 'YYYY-MM-DD') AS date,
         to_char(r."startAt", 'HH24:MI') AS "startTime",
         to_char(r."endAt", 'HH24:MI') AS "endTime",
         (EXTRACT(EPOCH FROM (r."endAt" - r."startAt")) / 60)::int AS "durationMinutes",
         a."startTime" AS "windowStart", a."endTime" AS "windowEnd",
         l.id AS "lecturerId", lu.name AS "lecturerName", l."academicTitle"
    FROM "Reservation" r
    JOIN "User" su ON su.id = r."studentId"
    LEFT JOIN "Student" s ON s."userId" = su.id
    JOIN "Availability" a ON a.id = r."availabilityId"
    JOIN "Lecturer" l ON l.id = a."lecturerId"
    JOIN "User" lu ON lu.id = l."userId"`;

async function addLog(client, { reservationId, actorId, fromStatus, toStatus, note }) {
  await client.query(
    `INSERT INTO "ReservationLog" ("reservationId", "changedById", "fromStatus", "toStatus", note)
     VALUES ($1, $2, $3, $4, $5)`,
    [reservationId, actorId, fromStatus, toStatus, note || null]
  );
}

async function notify(client, userId, message) {
  await client.query(`INSERT INTO "Notification" ("userId", message) VALUES ($1, $2)`, [userId, message]);
}

// POST /api/reservations
// body: { availabilityId, startTime?: "09:20", durationMinutes?: 20, purpose, meetingType, notes? }
// Tanpa startTime dan durationMinutes, reservasi mengambil seluruh rentang slot.
router.post('/', authorize('student'), async (req, res) => {
  const { availabilityId, startTime, durationMinutes, purpose, meetingType, notes } = req.body || {};
  const slotId = parseId(availabilityId);
  if (!purpose || !String(purpose).trim()) throw new HttpError(400, 'purpose wajib diisi');
  if (!MEETING_TYPES.includes(meetingType)) throw new HttpError(400, 'meetingType harus "offline" atau "online"');

  const hasStart = startTime !== undefined && startTime !== null && startTime !== '';
  const hasDuration = durationMinutes !== undefined && durationMinutes !== null && durationMinutes !== '';
  if (!hasStart || !hasDuration) throw new HttpError(400, 'Pilih jam mulai dan durasi konsultasi');
  if (hasStart) {
    if (!TIME_RE.test(startTime)) throw new HttpError(400, 'startTime harus berformat HH:MM');
    if (toMinutes(startTime) % STEP_MINUTES !== 0) {
      throw new HttpError(400, `Menit pada startTime harus kelipatan ${STEP_MINUTES}`);
    }
    const d = Number(durationMinutes);
    if (!Number.isInteger(d) || d < MIN_DURATION || d % STEP_MINUTES !== 0) {
      throw new HttpError(400, `durationMinutes minimal ${MIN_DURATION} dan harus kelipatan ${STEP_MINUTES}`);
    }
  }

  const reservationId = await withTransaction(async (client) => {
    // Kunci baris slot: booking ke slot yang sama diproses bergiliran, tidak bersamaan.
    const { rows: slots } = await client.query(
      `SELECT a.id, a.status, to_char(a.date, 'YYYY-MM-DD') AS date, a."startTime", a."endTime",
              l."userId" AS "lecturerUserId"
         FROM "Availability" a JOIN "Lecturer" l ON l.id = a."lecturerId"
        WHERE a.id = $1
        FOR UPDATE OF a`,
      [slotId]
    );
    const slot = slots[0];
    if (!slot) throw new HttpError(404, 'Slot tidak ditemukan');
    if (slot.status !== 'open') throw new HttpError(409, 'Slot sudah ditutup dosen');

    const startMin = hasStart ? toMinutes(startTime) : toMinutes(slot.startTime);
    const endMin = hasStart ? startMin + Number(durationMinutes) : toMinutes(slot.endTime);
    if (startMin < toMinutes(slot.startTime) || endMin > toMinutes(slot.endTime)) {
      throw new HttpError(400, `Waktu harus berada di dalam slot ${slot.startTime}–${slot.endTime}`);
    }
    const start = toHHMM(startMin);
    const end = toHHMM(endMin);

    const { rows: check } = await client.query(
      `SELECT ($1::date + $2::time) > LOCALTIMESTAMP AS "isFuture",
              EXISTS (
                SELECT 1 FROM "Reservation"
                 WHERE "availabilityId" = $4 AND status IN ('pending', 'approved')
                   AND tsrange("startAt", "endAt") && tsrange($1::date + $2::time, $1::date + $3::time)
              ) AS overlaps`,
      [slot.date, start, end, slotId]
    );
    if (!check[0].isFuture) throw new HttpError(400, 'Waktu yang dipilih sudah lewat');
    if (check[0].overlaps) {
      throw new HttpError(409, `Waktu ${start}–${end} bertabrakan dengan reservasi lain`);
    }

    const { rows } = await client.query(
      `INSERT INTO "Reservation"
         ("studentId", "availabilityId", "startAt", "endAt", purpose, "meetingType", notes, "updatedAt")
       VALUES ($1, $2, $3::date + $4::time, $3::date + $5::time, $6, $7, $8, NOW())
       RETURNING id`,
      [req.user.id, slotId, slot.date, start, end, String(purpose).trim(), meetingType, notes || null]
    );

    await addLog(client, { reservationId: rows[0].id, actorId: req.user.id, fromStatus: null, toStatus: 'pending' });
    await notify(
      client,
      slot.lecturerUserId,
      `Permintaan konsultasi baru dari ${req.user.name} pada ${slot.date} ${start}–${end}`
    );
    return rows[0].id;
  });

  const { rows } = await pool.query(`${RESERVATION_SELECT} WHERE r.id = $1`, [reservationId]);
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
      ORDER BY r."startAt" DESC`,
    [ownerId, status]
  );
  res.json({ data: rows });
});

// Ambil reservasi + pastikan user berhak melihatnya. Selain pemilik, dianggap tidak ada (404).
async function getAuthorizedReservation(client, id, user, lock = false) {
  const { rows } = await client.query(
    `SELECT r.id, r.status, r."studentId", r."availabilityId",
            to_char(r."startAt", 'YYYY-MM-DD') AS date,
            LOCALTIMESTAMP >= r."startAt" AS "hasStarted",
            LOCALTIMESTAMP < r."endAt" AS "endsInFuture",
            a."lecturerId", l."userId" AS "lecturerUserId"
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

  const earlyFinish = await withTransaction(async (client) => {
    const r = await getAuthorizedReservation(client, id, req.user, true);
    const allowed = TRANSITIONS[req.user.role][r.status] || [];
    if (!allowed.includes(toStatus)) {
      throw new HttpError(409, `Tidak bisa mengubah status dari "${r.status}" ke "${toStatus}"`);
    }
    if (toStatus === 'completed' && !r.hasStarted) {
      throw new HttpError(409, 'Konsultasi belum dimulai, belum bisa ditandai selesai');
    }

    const finishedEarly = toStatus === 'completed' && r.endsInFuture;

    // Selesai lebih awal: jam selesai dipotong ke waktu sekarang. Karena reservasi
    // 'completed' tidak lagi menahan waktu, sisa slot otomatis bisa dibooking lagi.
    await client.query(
      `UPDATE "Reservation"
          SET status = $1, "updatedAt" = NOW(),
              "endAt" = CASE WHEN $3::boolean
                             THEN GREATEST("startAt" + interval '1 minute', date_trunc('minute', LOCALTIMESTAMP))
                             ELSE "endAt" END
        WHERE id = $2`,
      [toStatus, id, finishedEarly]
    );

    const notifyUserId = req.user.role === 'student' ? r.lecturerUserId : r.studentId;
    await addLog(client, { reservationId: id, actorId: req.user.id, fromStatus: r.status, toStatus, note });
    await notify(client, notifyUserId, `Reservasi #${id} ${STATUS_LABEL[toStatus]} oleh ${req.user.name}`);

    if (!finishedEarly) return null;

    // Beri tahu mahasiswa berikutnya (reservasi approved terdekat di hari yang sama)
    // bahwa dosen sudah tersedia lebih awal. Jadwal resminya tidak berubah.
    const { rows: next } = await client.query(
      `SELECT r."id", r."studentId", u.name AS "studentName", to_char(r."startAt", 'HH24:MI') AS "startTime"
         FROM "Reservation" r
         JOIN "Availability" a ON a.id = r."availabilityId"
         JOIN "User" u ON u.id = r."studentId"
        WHERE a."lecturerId" = $1 AND r.status = 'approved'
          AND r."startAt"::date = $2::date AND r."startAt" > LOCALTIMESTAMP
        ORDER BY r."startAt"
        LIMIT 1`,
      [r.lecturerId, r.date]
    );
    if (!next[0]) return { notifiedReservationId: null, notifiedStudent: null };

    await notify(
      client,
      next[0].studentId,
      `${req.user.name} sudah selesai lebih awal dan tersedia sekarang. ` +
        `Jadwal Anda tetap pukul ${next[0].startTime}; jika bisa datang lebih awal, silakan.`
    );
    return { notifiedReservationId: next[0].id, notifiedStudent: next[0].studentName };
  });

  const { rows } = await pool.query(`${RESERVATION_SELECT} WHERE r.id = $1`, [id]);
  res.json({ data: earlyFinish ? { ...rows[0], earlyFinish } : rows[0] });
});

module.exports = router;
