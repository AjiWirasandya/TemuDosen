// Utilitas waktu untuk slot dengan durasi fleksibel.
// Semua jam dihitung dalam satuan menit sejak 00:00 supaya mudah dibandingkan.

const STEP_MINUTES = 5; // jam mulai harus kelipatan 5 menit
const MIN_DURATION = 10; // durasi konsultasi minimal
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Rentang waktu kosong di dalam slot, setelah dikurangi reservasi aktif
// dan waktu yang sudah lewat. Rentang yang lebih pendek dari MIN_DURATION dibuang.
// booked: [{ startTime, endTime }] dalam format HH:MM
// nowMinutes: menit saat ini jika slot ini hari ini, null jika slot di hari mendatang
function freeRanges(windowStart, windowEnd, booked, nowMinutes) {
  let cursor = toMinutes(windowStart);
  const end = toMinutes(windowEnd);
  if (nowMinutes !== null) {
    const roundedNow = Math.ceil(nowMinutes / STEP_MINUTES) * STEP_MINUTES;
    cursor = Math.max(cursor, roundedNow);
  }

  const ranges = [];
  const sorted = booked
    .map((b) => [toMinutes(b.startTime), toMinutes(b.endTime)])
    .sort((a, b) => a[0] - b[0]);

  for (const [bStart, bEnd] of sorted) {
    if (bStart > cursor) ranges.push([cursor, Math.min(bStart, end)]);
    cursor = Math.max(cursor, bEnd);
  }
  if (cursor < end) ranges.push([cursor, end]);

  return ranges
    .filter(([s, e]) => e - s >= MIN_DURATION)
    .map(([s, e]) => ({ startTime: toHHMM(s), endTime: toHHMM(e), minutes: e - s }));
}

module.exports = { STEP_MINUTES, MIN_DURATION, TIME_RE, toMinutes, toHHMM, freeRanges };
