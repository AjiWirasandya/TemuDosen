// Label dan format tampilan (Panduan bagian 3 dan 7).

export const STATUS_LABEL = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
  completed: 'Selesai',
};

export const MEETING_LABEL = { offline: 'Offline', online: 'Online' };

// "2026-12-15" -> "Selasa, 15 Desember 2026" (di-parse manual agar tidak bergeser karena zona waktu)
export function formatDate(value) {
  const [y, m, d] = String(value).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// "2026-12-11 18:06:55.5" -> "2026-12-11 18:06" (cukup 16 karakter pertama, sesuai Panduan)
export function formatDateTime(value) {
  return String(value || '').slice(0, 16);
}

// Keadaan slot untuk tampilan dosen. Backend hanya menyimpan open/closed;
// "penuh" dan "lewat" dihitung dari rentang kosong dan jam selesai slot.
export const SLOT_STATE = {
  open: { label: 'Tersedia', badge: 'badge-open' },
  full: { label: 'Penuh', badge: 'badge-booked' },
  past: { label: 'Sudah lewat', badge: 'badge-closed' },
  closed: { label: 'Ditutup', badge: 'badge-closed' },
};

export function slotState(slot, now = new Date()) {
  if (slot.status === 'closed') return 'closed';
  const [y, m, d] = String(slot.date).split('-').map(Number);
  const [hh, mm] = String(slot.endTime).split(':').map(Number);
  if (new Date(y, m - 1, d, hh, mm) <= now) return 'past';
  return slot.free.length === 0 ? 'full' : 'open';
}
