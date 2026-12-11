import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyReservations, updateReservationStatus } from '../../api';
import { MEETING_LABEL, STATUS_LABEL, formatDate, formatDateTime } from '../../utils/format';

// Mahasiswa hanya boleh membatalkan reservasi berstatus pending atau approved (Panduan bagian 7).
const CAN_CANCEL = ['pending', 'approved'];

export default function MyReservations() {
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

  async function handleCancel(reservation) {
    if (!window.confirm('Batalkan reservasi ini?')) return;
    setActionError('');
    setBusyId(reservation.id);
    try {
      await updateReservationStatus(reservation.id, 'cancelled');
    } catch (err) {
      setActionError(err.message); // mis. 409: status sudah berubah
    } finally {
      setBusyId(null);
      setReloadKey((k) => k + 1); // muat ulang daftar, juga saat gagal
    }
  }

  return (
    <section>
      <h1>Reservasi Saya</h1>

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
      {!loading && !error && items.length === 0 && <p>Belum ada reservasi.</p>}

      {!loading && (
        <ul className="reservation-list">
          {items.map((r) => (
            <li key={r.id} className="card">
              <h2>{r.lecturerName}</h2>
              <p>{r.academicTitle}</p>
              <p>{formatDate(r.date)}, {r.startTime}–{r.endTime}</p>
              <p>Jenis: {MEETING_LABEL[r.meetingType] || r.meetingType}</p>
              <p>Tujuan: {r.purpose}</p>
              {r.notes && <p>Catatan: {r.notes}</p>}
              <p>Status: <strong>{STATUS_LABEL[r.status] || r.status}</strong></p>
              <small>Diajukan {formatDateTime(r.createdAt)}</small>{' '}
              <Link to={`/student/reservations/${r.id}`}>Detail &amp; riwayat</Link>
              {CAN_CANCEL.includes(r.status) && (
                <div>
                  <button type="button" disabled={busyId === r.id} onClick={() => handleCancel(r)}>
                    {busyId === r.id ? 'Membatalkan...' : 'Batalkan'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
