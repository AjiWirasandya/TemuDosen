const { freeRanges } = require('./schedule');

const SLOT_COLUMNS = `a.id, a."lecturerId", to_char(a.date, 'YYYY-MM-DD') AS date, a."startTime", a."endTime", a.status`;

// Melengkapi setiap slot dengan:
//   booked: waktu yang sudah diambil reservasi aktif (tanpa identitas mahasiswa)
//   free:   rentang yang masih bisa dibooking (sudah memperhitungkan waktu yang lewat)
async function attachRanges(db, slots) {
  if (slots.length === 0) return [];

  const { rows: booked } = await db.query(
    `SELECT "availabilityId", to_char("startAt", 'HH24:MI') AS "startTime",
            to_char("endAt", 'HH24:MI') AS "endTime", status
       FROM "Reservation"
      WHERE "availabilityId" = ANY($1) AND status IN ('pending', 'approved')
      ORDER BY "startAt"`,
    [slots.map((s) => s.id)]
  );
  const { rows } = await db.query(
    `SELECT to_char(LOCALTIMESTAMP, 'YYYY-MM-DD') AS today,
            (EXTRACT(HOUR FROM LOCALTIMESTAMP) * 60 + EXTRACT(MINUTE FROM LOCALTIMESTAMP))::int AS minutes`
  );
  const now = rows[0];

  return slots.map((slot) => {
    const taken = booked
      .filter((b) => b.availabilityId === slot.id)
      .map(({ startTime, endTime, status }) => ({ startTime, endTime, status }));

    let nowMinutes = null; // slot di hari mendatang
    if (slot.date === now.today) nowMinutes = now.minutes;
    else if (slot.date < now.today) nowMinutes = 24 * 60; // slot sudah lewat seluruhnya

    const free = slot.status === 'open' ? freeRanges(slot.startTime, slot.endTime, taken, nowMinutes) : [];
    return { ...slot, booked: taken, free };
  });
}

module.exports = { SLOT_COLUMNS, attachRanges };
