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

// Status slot dosen (open / booked / closed). Label ini pilihan tampilan, bukan dari Panduan.
export const SLOT_STATUS_LABEL = { open: 'Tersedia', booked: 'Dibooking', closed: 'Ditutup' };
