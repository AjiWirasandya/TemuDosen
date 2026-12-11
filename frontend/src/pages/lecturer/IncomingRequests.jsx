import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyReservations, updateReservationStatus } from '../../api';
import { MEETING_LABEL, STATUS_LABEL, formatDate, formatDateTime } from '../../utils/format';

// Tombol per status reservasi untuk dosen (Panduan bagian 7). Status lain tidak punya tombol.
const ACTIONS = {
  pending: [
    { status: 'approved', label: 'Setujui' },
    { status: 'rejected', label: 'Tolak', confirm: 'Tolak permintaan ini?' },
  ],
  approved: [
    { status: 'completed', label: 'Tandai selesai' },
    { status: 'cancelled', label: 'Batalkan', confirm: 'Batalkan reservasi ini?' },
  ],
};

export default function IncomingRequests() {
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getMyReservations(status)
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, reloadKey]);

  async function handleAction(reservation, action) {
    if (action.confirm && !window.confirm(action.confirm)) return;
    setActionError('');
    setBusyId(reservation.id);
    try {
      await updateReservationStatus(reservation.id, action.status);
    } catch (err) {
      setActionError(err.message); // mis. 409: status sudah berubah
    } finally {
      setBusyId(null);
      setReloadKey((k) => k + 1); // muat ulang daftar, juga saat gagal
    }
  }

  return (
    <section>
      <h1>Permintaan Masuk</h1>

      <label htmlFor="status">Filter status</label>{' '}
      <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Semua</option>
        {Object.entries(STATUS_LABEL).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>

      {actionError && <p role="alert" className="form-error">{actionError}</p>}
      {loading && <p>Memuat...</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Belum ada permintaan.</p>}

      {!loading && (
        <ul className="reservation-list">
          {items.map((r) => (
            <li key={r.id} className="card">
              <h2>{r.studentName}</h2>
              <p>NIM: {r.studentNumber}</p>
              <p>{formatDate(r.date)}, {r.startTime}–{r.endTime}</p>
              <p>Jenis: {MEETING_LABEL[r.meetingType] || r.meetingType}</p>
              <p>Tujuan: {r.purpose}</p>
              {r.notes && <p>Catatan: {r.notes}</p>}
              <p>Status: <strong>{STATUS_LABEL[r.status] || r.status}</strong></p>
              <small>Diajukan {formatDateTime(r.createdAt)}</small>{' '}
              <Link to={`/lecturer/reservations/${r.id}`}>Detail &amp; riwayat</Link>
              {(ACTIONS[r.status] || []).length > 0 && (
                <div>
                  {ACTIONS[r.status].map((action) => (
                    <button
                      key={action.status}
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => handleAction(r, action)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
