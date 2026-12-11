import { useEffect, useState } from 'react';
import { getMyReservations, updateReservationStatus } from '../../api';
import ReservationBoard from '../../components/ReservationBoard';
import StatusTabs from '../../components/StatusTabs';

// Permintaan konsultasi untuk slot milik dosen. Tombol aksi mengikuti Panduan bagian 7.
export default function IncomingRequests() {
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionInfo, setActionInfo] = useState('');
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
    setActionInfo('');
    setBusyId(reservation.id);
    try {
      const updated = await updateReservationStatus(reservation.id, action.status);
      // Selesai lebih awal: sisa waktu dibuka lagi dan mahasiswa berikutnya diberi tahu (Panduan bagian 6).
      if (updated?.earlyFinish) {
        const who = updated.earlyFinish.notifiedStudent;
        setActionInfo(
          who
            ? `Selesai lebih awal. ${who} sudah diberi tahu bahwa Anda tersedia, dan sisa waktu dibuka lagi untuk booking.`
            : 'Selesai lebih awal. Sisa waktu dibuka lagi untuk booking.'
        );
      }
    } catch (err) {
      setActionError(err.message); // mis. 409: status sudah berubah, atau konsultasi belum dimulai
    } finally {
      setBusyId(null);
      setReloadKey((k) => k + 1); // muat ulang daftar, juga saat gagal
    }
  }

  return (
    <section>
      <header className="page-head">
        <h1>Permintaan Masuk</h1>
        <p>Setujui atau tolak permintaan konsultasi dari mahasiswa.</p>
      </header>
      <StatusTabs value={status} onChange={setStatus} />

      {actionInfo && <p role="status" className="form-success">{actionInfo}</p>}
      {actionError && <p role="alert" className="form-error">{actionError}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {loading && items.length === 0 && <p>Memuat...</p>}
      {!loading && !error && items.length === 0 && <p className="res-empty">Belum ada permintaan dengan status ini.</p>}

      {items.length > 0 && (
        <ReservationBoard items={items} role="lecturer" busyId={busyId} onAction={handleAction} />
      )}
    </section>
  );
}
