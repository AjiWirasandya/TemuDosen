import { Link } from 'react-router-dom';
import { MEETING_LABEL, STATUS_LABEL, formatDateTime } from '../utils/format';
import { dateParts } from '../utils/reservationGroups';
import { actionsFor } from '../utils/reservationActions';

const FINAL = ['rejected', 'cancelled', 'completed'];

// Satu kartu reservasi. role menentukan siapa "pihak lain" yang ditampilkan dan tombol aksinya.
export default function ReservationCard({ reservation: r, role, busy, onAction }) {
  const p = dateParts(r.date);
  const isStudent = role === 'student';
  const actions = actionsFor(role, r.status);
  const detailPath = `/${isStudent ? 'student' : 'lecturer'}/reservations/${r.id}`;

  return (
    <li className={`res-card${FINAL.includes(r.status) ? ' is-final' : ''}`}>
      <div className="res-date" aria-label={`${p.weekday} ${p.day} ${p.month} ${p.year}`}>
        <span className="res-weekday">{p.weekday}</span>
        <span className="res-day">{p.day}</span>
        <span className="res-month">{p.month}</span>
      </div>

      <div className="res-body">
        <div className="res-head">
          {isStudent ? (
            <h2>{r.purpose}</h2>
          ) : (
            <h2>
              {r.studentName}
              {r.studentNumber && <span className="res-nim"> · NIM {r.studentNumber}</span>}
            </h2>
          )}
          <span className={`badge badge-${r.status}`}>{STATUS_LABEL[r.status] || r.status}</span>
        </div>

        {isStudent ? (
          <p className="res-who">
            {r.lecturerName}
            {r.academicTitle ? `, ${r.academicTitle}` : ''}
          </p>
        ) : (
          <p className="res-who">{r.purpose}</p>
        )}
        <p className="res-time">
          {r.startTime}–{r.endTime}
          {r.durationMinutes ? ` (${r.durationMinutes} menit)` : ''} · {MEETING_LABEL[r.meetingType] || r.meetingType}
        </p>
        {r.notes && <p className="res-notes">Catatan: {r.notes}</p>}
      </div>

      <div className="res-foot">
        <small>Diajukan {formatDateTime(r.createdAt)}</small>
        <div className="res-actions">
          <Link to={detailPath}>Detail &amp; riwayat</Link>
          {actions.map((action) => (
            <button
              key={action.status}
              type="button"
              className={action.confirm ? 'btn-danger' : undefined}
              disabled={busy}
              onClick={() => onAction(r, action)}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </li>
  );
}
