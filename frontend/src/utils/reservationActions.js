// Tombol aksi per role dan status reservasi (Panduan bagian 7).
// Backend tetap menolak transisi lain dengan 409.
export const RESERVATION_ACTIONS = {
  student: {
    pending: [{ status: 'cancelled', label: 'Batalkan', confirm: 'Batalkan reservasi ini?' }],
    approved: [{ status: 'cancelled', label: 'Batalkan', confirm: 'Batalkan reservasi ini?' }],
  },
  lecturer: {
    pending: [
      { status: 'approved', label: 'Setujui' },
      { status: 'rejected', label: 'Tolak', confirm: 'Tolak permintaan ini?' },
    ],
    approved: [
      { status: 'completed', label: 'Tandai selesai' },
      { status: 'cancelled', label: 'Batalkan', confirm: 'Batalkan reservasi ini?' },
    ],
  },
};

export function actionsFor(role, status) {
  return RESERVATION_ACTIONS[role]?.[status] || [];
}
