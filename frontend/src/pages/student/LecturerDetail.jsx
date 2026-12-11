import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createReservation, getLecturer, getLecturerAvailabilities } from '../../api';
import { formatDate } from '../../utils/format';

export default function LecturerDetail() {
  const { id } = useParams();

  const [lecturer, setLecturer] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [purpose, setPurpose] = useState('');
  const [meetingType, setMeetingType] = useState('offline');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSelectedId(null);
    setFormError('');
    setSuccess('');
    Promise.all([getLecturer(id), getLecturerAvailabilities(id)])
      .then(([lec, availabilities]) => {
        if (!active) return;
        setLecturer(lec);
        setSlots(availabilities);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Muat ulang slot; lepas pilihan jika slot yang dipilih sudah tidak tersedia.
  const reloadSlots = useCallback(async () => {
    const data = await getLecturerAvailabilities(id);
    setSlots(data);
    setSelectedId((current) => (data.some((s) => s.id === current) ? current : null));
  }, [id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccess('');
    if (!selectedId) {
      setFormError('Pilih salah satu slot terlebih dahulu.');
      return;
    }
    if (!purpose.trim()) {
      setFormError('Tujuan konsultasi wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await createReservation({
        availabilityId: selectedId,
        purpose: purpose.trim(),
        meetingType,
        notes: notes.trim() || undefined,
      });
      setSuccess('Permintaan konsultasi terkirim. Menunggu persetujuan dosen.');
      setSelectedId(null);
      setPurpose('');
      setNotes('');
      setMeetingType('offline');
    } catch (err) {
      setFormError(err.message); // termasuk 409: slot sudah dibooking orang lain
    } finally {
      setSubmitting(false);
    }

    // Selalu muat ulang slot setelah mencoba booking (berhasil maupun 409).
    try {
      await reloadSlots();
    } catch {
      // abaikan; daftar lama tetap tampil
    }
  }

  if (loading) return <p>Memuat...</p>;
  if (error) {
    return (
      <section>
        <p role="alert" className="form-error">{error}</p>
        <Link to="/student">Kembali ke daftar dosen</Link>
      </section>
    );
  }

  return (
    <section>
      <Link to="/student">&larr; Daftar dosen</Link>
      <h1>{lecturer.name}</h1>
      <p>{lecturer.academicTitle}</p>
      <p>{lecturer.department} · {lecturer.studyProgram}</p>
      {lecturer.bio && <p>{lecturer.bio}</p>}

      <h2>Slot tersedia</h2>
      {slots.length === 0 && <p>Belum ada slot tersedia.</p>}

      {success && (
        <p role="status" className="form-success">
          {success} <Link to="/student/reservations">Lihat reservasi saya</Link>
        </p>
      )}

      {slots.length > 0 && (
        <form onSubmit={handleSubmit}>
          <fieldset disabled={submitting}>
            <legend>Pilih slot</legend>
            {slots.map((s) => (
              <div key={s.id}>
                <label>
                  <input
                    type="radio"
                    name="slot"
                    value={s.id}
                    checked={selectedId === s.id}
                    onChange={() => setSelectedId(s.id)}
                  />{' '}
                  {formatDate(s.date)}, {s.startTime}–{s.endTime}
                </label>
              </div>
            ))}
          </fieldset>

          {selectedId && (
            <fieldset disabled={submitting}>
              <legend>Detail konsultasi</legend>

              <label htmlFor="purpose">Tujuan</label>
              <input
                id="purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Bimbingan skripsi bab 2"
                required
              />

              <label htmlFor="meetingType">Jenis pertemuan</label>
              <select id="meetingType" value={meetingType} onChange={(e) => setMeetingType(e.target.value)}>
                <option value="offline">Offline</option>
                <option value="online">Online</option>
              </select>

              <label htmlFor="notes">Catatan (opsional)</label>
              <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </fieldset>
          )}

          {formError && <p role="alert" className="form-error">{formError}</p>}

          <button type="submit" disabled={submitting || !selectedId}>
            {submitting ? 'Mengirim...' : 'Ajukan konsultasi'}
          </button>
        </form>
      )}
    </section>
  );
}
