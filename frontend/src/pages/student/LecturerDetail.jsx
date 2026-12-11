import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createReservation, getLecturer, getLecturerAvailabilities } from '../../api';
import { formatDate } from '../../utils/format';
import { DURATION_OPTIONS, addMinutes, longestFree, startTimeGroups } from '../../utils/schedule';
import SlotTimeline from '../../components/SlotTimeline';
import Icon from '../../components/Icon';
import { initials } from '../../utils/format';

const rangeText = (ranges) => ranges.map((r) => `${r.startTime}–${r.endTime}`).join(', ');

export default function LecturerDetail() {
  const { id } = useParams();

  const [lecturer, setLecturer] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [duration, setDuration] = useState(30);
  const [startTime, setStartTime] = useState('');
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

  const selectedSlot = slots.find((s) => s.id === selectedId) || null;
  const groups = useMemo(
    () => (selectedSlot ? startTimeGroups(selectedSlot.free, duration) : []),
    [selectedSlot, duration]
  );
  const allTimes = groups.flatMap((g) => g.times);
  // Jam yang dipilih tetap dipakai selama masih valid; jika tidak, ambil jam kosong paling awal.
  const effectiveStart = allTimes.includes(startTime) ? startTime : allTimes[0] || '';
  const maxFree = selectedSlot ? longestFree(selectedSlot.free) : 0;

  function selectSlot(id) {
    setSelectedId(id);
    setStartTime('');
    setFormError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccess('');
    if (!selectedId) {
      setFormError('Pilih salah satu slot terlebih dahulu.');
      return;
    }
    if (!effectiveStart) {
      setFormError('Tidak ada waktu kosong untuk durasi ini. Pilih durasi yang lebih pendek.');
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
        startTime: effectiveStart,
        durationMinutes: duration,
        purpose: purpose.trim(),
        meetingType,
        notes: notes.trim() || undefined,
      });
      setSuccess(
        `Permintaan konsultasi ${effectiveStart}–${addMinutes(effectiveStart, duration)} terkirim. Menunggu persetujuan dosen.`
      );
      setSelectedId(null);
      setStartTime('');
      setPurpose('');
      setNotes('');
      setMeetingType('offline');
    } catch (err) {
      setFormError(err.message); // termasuk 409: waktu sudah diambil mahasiswa lain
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

  if (loading) return <p className="muted">Memuat...</p>;
  if (error) {
    return (
      <section>
        <p role="alert" className="form-error">{error}</p>
        <Link to="/student">Kembali ke daftar dosen</Link>
      </section>
    );
  }

  const endTime = effectiveStart ? addMinutes(effectiveStart, duration) : '';

  return (
    <section>
      <Link to="/student" className="back-link">
        <Icon name="arrowLeft" size={16} /> Daftar dosen
      </Link>

      <header className="lecturer-header">
        <span className="avatar avatar-xl" aria-hidden="true">{initials(lecturer.name)}</span>
        <div>
          <h1>{lecturer.name}</h1>
          <p className="lecturer-meta">
            {lecturer.academicTitle && <span>{lecturer.academicTitle}</span>}
            <span>{lecturer.department}</span>
            <span>{lecturer.studyProgram}</span>
          </p>
          {lecturer.bio && <p className="lecturer-bio">{lecturer.bio}</p>}
        </div>
      </header>

      {success && (
        <p role="status" className="form-success">
          {success} <Link to="/student/reservations">Lihat reservasi saya</Link>
        </p>
      )}

      {slots.length === 0 && (
        <div className="empty-state">
          <Icon name="clock" size={22} />
          <p>Dosen ini belum membuka slot konsultasi. Coba cek lagi nanti.</p>
        </div>
      )}

      {slots.length > 0 && (
        <form className="booking" onSubmit={handleSubmit}>
          <div className="booking-main">
            <h2 className="section-title">
              <span className="step">1</span> Pilih slot
            </h2>
            <fieldset disabled={submitting} className="slot-picker">
              <legend className="sr-only">Pilih slot</legend>
              {slots.map((s) => (
                <div key={s.id} className={`slot-option${selectedId === s.id ? ' is-selected' : ''}`}>
                  <label>
                    <span className="slot-option-head">
                      <input
                        type="radio"
                        name="slot"
                        value={s.id}
                        checked={selectedId === s.id}
                        onChange={() => selectSlot(s.id)}
                      />
                      <span className="slot-option-date">{formatDate(s.date)}</span>
                      <span className="slot-option-range">{s.startTime}–{s.endTime}</span>
                    </span>
                    <SlotTimeline
                      slot={s}
                      selection={selectedId === s.id && effectiveStart ? { start: effectiveStart, end: endTime } : null}
                    />
                    <small className="slot-free">Kosong: {rangeText(s.free)}</small>
                  </label>
                </div>
              ))}
            </fieldset>

            {selectedSlot && (
              <fieldset disabled={submitting} className="time-fields">
                <legend className="sr-only">Durasi dan jam mulai</legend>
                <h2 className="section-title">
                  <span className="step">2</span> Atur waktu
                </h2>

                <p className="picker-label" id="durationLabel">Durasi</p>
                <div className="choice-row" role="group" aria-labelledby="durationLabel">
                  {DURATION_OPTIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`choice${duration === d ? ' active' : ''}`}
                      aria-pressed={duration === d}
                      disabled={d > maxFree}
                      title={d > maxFree ? 'Tidak ada waktu kosong sepanjang ini' : undefined}
                      onClick={() => setDuration(d)}
                    >
                      {d} menit
                    </button>
                  ))}
                </div>

                <p className="picker-label" id="startLabel">Jam mulai</p>
                {allTimes.length === 0 && (
                  <p className="field-help">Tidak ada waktu kosong untuk durasi ini. Pilih durasi yang lebih pendek.</p>
                )}
                <div className="start-groups" role="group" aria-labelledby="startLabel">
                  {groups.map((g) => (
                    <div key={g.label} className="start-group">
                      <small>Kosong {g.label}</small>
                      <div className="choice-row">
                        {g.times.map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`choice choice-time${effectiveStart === t ? ' active' : ''}`}
                            aria-pressed={effectiveStart === t}
                            onClick={() => setStartTime(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {selectedSlot.booked.length > 0 && (
                  <p className="slot-booked">Sudah terisi: {rangeText(selectedSlot.booked)}</p>
                )}
              </fieldset>
            )}
          </div>

          <aside className="booking-side">
            <div className="summary">
              <p className="summary-label">Jadwal kamu</p>
              {selectedSlot && effectiveStart ? (
                <>
                  <p className="summary-time">
                    {effectiveStart}<span>–</span>{endTime}
                  </p>
                  <p className="summary-date">
                    {formatDate(selectedSlot.date)} <span className="summary-duration">{duration} menit</span>
                  </p>
                </>
              ) : (
                <p className="summary-empty">
                  {selectedSlot ? 'Pilih durasi yang muat di slot ini.' : 'Pilih slot di sebelah kiri untuk mulai.'}
                </p>
              )}
            </div>

            {selectedSlot && (
              <fieldset disabled={submitting} className="summary-fields">
                <legend className="sr-only">Detail konsultasi</legend>
                <label htmlFor="purpose">Tujuan</label>
                <input
                  id="purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Contoh: Bimbingan skripsi bab 2"
                  required
                />

                <p className="picker-label" id="meetingLabel">Jenis pertemuan</p>
                <div className="segmented" role="group" aria-labelledby="meetingLabel">
                  {[
                    ['offline', 'Offline', 'pin'],
                    ['online', 'Online', 'video'],
                  ].map(([value, label, icon]) => (
                    <button
                      key={value}
                      type="button"
                      className={meetingType === value ? 'active' : undefined}
                      aria-pressed={meetingType === value}
                      onClick={() => setMeetingType(value)}
                    >
                      <Icon name={icon} size={16} /> {label}
                    </button>
                  ))}
                </div>

                <label htmlFor="notes">Catatan (opsional)</label>
                <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
              </fieldset>
            )}

            {formError && <p role="alert" className="form-error">{formError}</p>}

            <button type="submit" className="btn-block" disabled={submitting || !selectedId}>
              {submitting ? 'Mengirim...' : 'Ajukan konsultasi'}
            </button>
          </aside>
        </form>
      )}
    </section>
  );
}
