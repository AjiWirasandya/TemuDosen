// Perhitungan jam untuk form booking (Panduan bagian 5).
// Aturan yang sama divalidasi ulang di backend: jam mulai kelipatan 5 menit, durasi minimal 10 menit.

export const STEP_MINUTES = 5;
export const DURATION_OPTIONS = [15, 20, 30, 45, 60];

export function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

export function toHHMM(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function addMinutes(hhmm, minutes) {
  return toHHMM(toMinutes(hhmm) + minutes);
}

// Pilihan jam mulai untuk durasi tertentu, dikelompokkan per rentang kosong.
// free: [{ startTime, endTime }] dari backend
// -> [{ label: "09:00–09:30", times: ["09:00", "09:05", ...] }]
// Rentang yang lebih pendek dari durasi dilewati.
export function startTimeGroups(free, duration) {
  return free
    .map((range) => {
      const first = toMinutes(range.startTime);
      const last = toMinutes(range.endTime) - duration;
      const times = [];
      for (let t = first; t <= last; t += STEP_MINUTES) times.push(toHHMM(t));
      return { label: `${range.startTime}–${range.endTime}`, times };
    })
    .filter((group) => group.times.length > 0);
}

// Durasi terpanjang yang masih muat di salah satu rentang kosong.
export function longestFree(free) {
  return free.reduce((max, r) => Math.max(max, toMinutes(r.endTime) - toMinutes(r.startTime)), 0);
}
