// Mengelompokkan reservasi berdasarkan waktu, apa pun statusnya.
// - Akan datang: jam selesai belum lewat (termasuk yang sedang berlangsung), urut dari yang terdekat.
// - Sudah lewat: jam selesai sudah lewat, urut dari yang paling baru lewat.
// Tanggal "YYYY-MM-DD" dan jam "HH:MM" di-parse manual sebagai waktu lokal.

function toLocal(date, time) {
  const [y, m, d] = String(date).split('-').map(Number);
  const [hh, mm] = String(time || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

export function groupByTime(items, now = new Date()) {
  const withTimes = items.map((r) => ({
    r,
    start: toLocal(r.date, r.startTime).getTime(),
    end: toLocal(r.date, r.endTime).getTime(),
  }));

  const upcoming = withTimes
    .filter((x) => x.end > now.getTime())
    .sort((a, b) => a.start - b.start || a.r.id - b.r.id)
    .map((x) => x.r);

  const past = withTimes
    .filter((x) => x.end <= now.getTime())
    .sort((a, b) => b.start - a.start || b.r.id - a.r.id)
    .map((x) => x.r);

  return { upcoming, past };
}

// "2026-12-14" -> { weekday: "Sen", day: "14", month: "Des" }
export function dateParts(date) {
  const d = toLocal(date, '00:00');
  return {
    weekday: d.toLocaleDateString('id-ID', { weekday: 'short' }).replace('.', ''),
    day: String(d.getDate()),
    month: d.toLocaleDateString('id-ID', { month: 'short' }).replace('.', ''),
    year: String(d.getFullYear()),
  };
}
