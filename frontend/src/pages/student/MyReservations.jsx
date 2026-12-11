import { useEffect, useState } from 'react';
import { getMyReservations, updateReservationStatus } from '../../api';
import ReservationBoard from '../../components/ReservationBoard';
import StatusTabs from '../../components/StatusTabs';

// Reservasi milik mahasiswa. Mahasiswa hanya boleh membatalkan reservasi pending/approved (Panduan bagian 7).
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
      <header className="page-head">
        <h1>Reservasi Saya</h1>
        <p>Jadwal terdekat paling atas. Batalkan dari kartunya jika berhalangan.</p>
      </header>
      <StatusTabs value={status} onChange={setStatus} />

      {actionError && <p role="alert" className="form-error">{actionError}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {loading && items.length === 0 && <p>Memuat...</p>}
      {!loading && !error && items.length === 0 && <p className="res-empty">Belum ada reservasi dengan status ini.</p>}

      {items.length > 0 && (
        <ReservationBoard items={items} role="student" busyId={busyId} onAction={handleAction} />
      )}
    </section>
  );
}
