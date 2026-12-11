import ReservationCard from './ReservationCard';
import { groupByTime } from '../utils/reservationGroups';

// Daftar reservasi dibagi "Akan datang" dan "Sudah lewat". Dipakai mahasiswa dan dosen.
export default function ReservationBoard({ items, role, busyId, onAction }) {
  const { upcoming, past } = groupByTime(items);

  const renderList = (list) => (
    <ul className="res-list">
      {list.map((r) => (
        <ReservationCard key={r.id} reservation={r} role={role} busy={busyId === r.id} onAction={onAction} />
      ))}
    </ul>
  );

  return (
    <>
      <h2 className="res-group-title">
        Akan datang <span>{upcoming.length}</span>
      </h2>
      {upcoming.length > 0 ? renderList(upcoming) : <p className="res-empty">Tidak ada jadwal mendatang.</p>}

      {past.length > 0 && (
        <>
          <h2 className="res-group-title">
            Sudah lewat <span>{past.length}</span>
          </h2>
          {renderList(past)}
        </>
      )}
    </>
  );
}
