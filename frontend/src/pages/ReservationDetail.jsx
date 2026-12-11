import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getReservation, updateReservationStatus } from '../api';
import { useAuth } from '../auth/AuthContext';
import Icon from '../components/Icon';
import { homeFor } from '../auth/roles';
import { MEETING_LABEL, STATUS_LABEL, formatDate, formatDateTime } from '../utils/format';
import { actionsFor } from '../utils/reservationActions';

// Detail reservasi + riwayat status. Dipakai mahasiswa dan dosen.
export default function ReservationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStudent = user.role === 'student';
  const backTo = isStudent ? '/student/reservations' : homeFor(user.role);

  const [reservation, setReservation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionInfo, setActionInfo] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getReservation(id)
      .then((data) => {
        if (active) setReservation(data);
      })
      .catch((err) => {
        if (active) setError(err.message); // 404 juga untuk reservasi milik orang lain
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  async function handleAction(action) {
    if (action.confirm && !window.confirm(action.confirm)) return;
    setActionError('');
    setActionInfo('');
    setBusy(true);
    try {
      const updated = await updateReservationStatus(reservation.id, action.status, note.trim() || undefined);
      setNote('');
      if (updated?.earlyFinish) {
        const who = updated.earlyFinish.notifiedStudent;
        setActionInfo(
          who
            ? `Selesai lebih awal. ${who} sudah diberi tahu bahwa Anda tersedia, dan sisa waktu dibuka lagi untuk booking.`
            : 'Selesai lebih awal. Sisa waktu dibuka lagi untuk booking.'
        );
      }
    } catch (err) {
      setActionError(err.message); // mis. 409: status sudah berubah
    } finally {
      setBusy(false);
      setReloadKey((k) => k + 1); // muat ulang dari server, juga saat gagal
    }
  }

  if (loading && !reservation) return <p>Memuat...</p>;
  if (error) {
    return (
      <section>
        <p role="alert" className="form-error">{error}</p>
        <Link to={backTo}>Kembali</Link>
      </section>
    );
  }

  const r = reservation;
  const actions = actionsFor(user.role, r.status);

  return (
    <section>
      <Link to={backTo} className="back-link">
        <Icon name="arrowLeft" size={16} /> Kembali
      </Link>
      <h1>Reservasi #{r.id}</h1>

      <div className="card">
        <dl className="detail-list">
          <dt>Status</dt>
          <dd>
            <strong className={`badge badge-${r.status}`}>{STATUS_LABEL[r.status] || r.status}</strong>
          </dd>
          {isStudent ? (
            <>
              <dt>Dosen</dt>
              <dd>{r.lecturerName}{r.academicTitle ? `, ${r.academicTitle}` : ''}</dd>
            </>
          ) : (
            <>
              <dt>Mahasiswa</dt>
              <dd>{r.studentName}{r.studentNumber ? ` (NIM ${r.studentNumber})` : ''}</dd>
            </>
          )}
          <dt>Jadwal</dt>
          <dd>
            <strong>{formatDate(r.date)}, {r.startTime}–{r.endTime}</strong>
            {r.durationMinutes ? ` (${r.durationMinutes} menit)` : ''}
          </dd>
          <dt>Jenis</dt>
          <dd>{MEETING_LABEL[r.meetingType] || r.meetingType}</dd>
          <dt>Tujuan</dt>
          <dd>{r.purpose}</dd>
          {r.notes && (
            <>
              <dt>Catatan</dt>
              <dd>{r.notes}</dd>
            </>
          )}
          <dt>Diajukan</dt>
          <dd>{formatDateTime(r.createdAt)}</dd>
        </dl>
      </div>

      {actions.length > 0 && (
        <div className="card">
          <label htmlFor="note">Pesan (opsional, ikut tercatat di riwayat)</label>
          <input
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={isStudent ? 'Contoh: Ada jadwal bentrok' : 'Contoh: Silakan ke ruang dosen'}
            disabled={busy}
          />
          <div>
            {actions.map((action) => (
              <button
                key={action.status}
                type="button"
                className={action.confirm ? 'btn-danger' : undefined}
                disabled={busy} onClick={() => handleAction(action)}>
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {actionInfo && <p role="status" className="form-success">{actionInfo}</p>}
      {actionError && <p role="alert" className="form-error">{actionError}</p>}

      <h2>Riwayat status</h2>
      <ol className="timeline">
        {(r.logs || []).map((log, i) => (
          <li key={i}>
            <strong>
              {log.fromStatus ? `${STATUS_LABEL[log.fromStatus] || log.fromStatus} → ` : 'Diajukan: '}
              {STATUS_LABEL[log.toStatus] || log.toStatus}
            </strong>
            <div>
              oleh {log.changedBy} · {formatDateTime(log.createdAt)}
            </div>
            {log.note && <div>Pesan: {log.note}</div>}
          </li>
        ))}
      </ol>
    </section>
  );
}
