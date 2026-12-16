import { useEffect, useState } from 'react';
import { closeAvailability, createAvailability, getMyAvailabilities } from '../../api';
import { SLOT_STATE, formatDate, slotState } from '../../utils/format';
import SlotTimeline from '../../components/SlotTimeline';

// Hanya untuk membatasi input tanggal di form; validasi sebenarnya tetap di backend.
function todayLocal() {
  return new Date().toLocaleDateString('en-CA'); // "YYYY-MM-DD"
}

export default function ManageSlots() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getMyAvailabilities()
      .then((data) => {
        if (active) setSlots(data);
      })
      .catch((err) => {
        if (!active) return;
        setSlots([]);
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await createAvailability({ date, startTime, endTime });
      setSuccess('Slot berhasil ditambahkan.');
      setDate('');
      setStartTime('');
      setEndTime('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err.message); // 400 (format/jam/tanggal lewat) atau 409 (bertabrakan)
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClose(slot) {
    if (!window.confirm('Tutup slot ini? Slot tidak akan bisa dibooking lagi.')) return;
    setActionError('');
    setBusyId(slot.id);
    try {
      await closeAvailability(slot.id);
    } catch (err) {
      setActionError(err.message); // mis. 409: masih ada reservasi aktif di slot ini
    } finally {
      setBusyId(null);
      setReloadKey((k) => k + 1);
    }
  }

  return (
    <section>
      <header className="page-head">
        <h1>Kelola Slot</h1>
        <p>Buka rentang waktu konsultasi. Mahasiswa memilih jam dan durasi di dalamnya.</p>
      </header>

      <div className="slots-layout">
        <div className="slots-main">
          <h2>Slot saya</h2>
          {actionError && <p role="alert" className="form-error">{actionError}</p>}
          {loading && <p>Memuat...</p>}
          {error && <p role="alert" className="form-error">{error}</p>}
          {!loading && !error && slots.length === 0 && <p>Belum ada slot.</p>}

          {!loading && (
            <ul className="slot-list">
              {slots.map((s) => {
                const state = slotState(s);
                return (
                  <li key={s.id} className="card">
                    <span>{formatDate(s.date)}, {s.startTime}–{s.endTime}</span>{' '}
                    <strong className={`badge ${SLOT_STATE[state].badge}`}>{SLOT_STATE[state].label}</strong>{' '}
                    {(state === 'open' || state === 'full') && s.booked.length === 0 && (
                      <button type="button" className="btn-danger" disabled={busyId === s.id} onClick={() => handleClose(s)}>
                        {busyId === s.id ? 'Menutup...' : 'Tutup'}
                      </button>
                    )}
                    {state !== 'closed' && state !== 'past' && <SlotTimeline slot={s} />}
                    {s.booked.length > 0 && (
                      <small className="slot-booked">
                        Terisi: {s.booked.map((b) => `${b.startTime}–${b.endTime}`).join(', ')}
                      </small>
                    )}
                    {state === 'open' && (
                      <small className="slot-free">
                        Kosong: {s.free.map((f) => `${f.startTime}–${f.endTime}`).join(', ')}
                      </small>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="slots-side">
          <form className="slots-form" onSubmit={handleCreate}>
            <fieldset disabled={submitting}>
              <legend>Tambah slot</legend>

              <label htmlFor="date">Tanggal</label>
              <input id="date" type="date" min={todayLocal()} value={date} onChange={(e) => setDate(e.target.value)} required />

              <label htmlFor="startTime">Jam mulai</label>
              <input id="startTime" type="time" step="300" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />

              <label htmlFor="endTime">Jam selesai</label>
              <input id="endTime" type="time" step="300" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </fieldset>

            <p className="form-hint">
              Contoh 09:00–14:00. Beberapa mahasiswa bisa konsultasi di satu slot selama waktunya tidak bertabrakan.
              Menit harus kelipatan 5.
            </p>

            {formError && <p role="alert" className="form-error">{formError}</p>}
            {success && <p role="status" className="form-success">{success}</p>}

            <button type="submit" disabled={submitting}>{submitting ? 'Menyimpan...' : 'Tambah slot'}</button>
          </form>
        </aside>
      </div>
    </section>
  );
}
