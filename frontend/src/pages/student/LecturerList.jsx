import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLecturers } from '../../api';
import Icon from '../../components/Icon';
import { initials } from '../../utils/format';

export default function LecturerList() {
  const [search, setSearch] = useState('');
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    // Tunda sebentar saat mengetik agar tidak mengirim request di setiap huruf.
    const timer = setTimeout(
      () => {
        getLecturers(search.trim())
          .then((data) => {
            if (active) setLecturers(data);
          })
          .catch((err) => {
            if (!active) return;
            setLecturers([]);
            setError(err.message);
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      },
      search ? 300 : 0
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  return (
    <section>
      <header className="page-head">
        <h1>Daftar Dosen</h1>
        <p>Pilih dosen untuk melihat jadwal konsultasi yang masih kosong.</p>
      </header>

      <label htmlFor="search" className="sr-only">Cari nama dosen, fakultas, atau program studi</label>
      <div className="search-field">
        <Icon name="search" />
        <input
          id="search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama dosen, fakultas, atau program studi"
        />
      </div>

      {loading && <p>Memuat...</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {!loading && !error && lecturers.length === 0 && <p>Dosen tidak ditemukan.</p>}

      <ul className="lecturer-list">
        {lecturers.map((l) => (
          <li key={l.id}>
            <Link to={`/student/lecturers/${l.id}`} className="lecturer-row">
              <span className="avatar avatar-lg" aria-hidden="true">{initials(l.name)}</span>
              <span className="lecturer-row-text">
                <strong>{l.name}</strong>
                <span className="lecturer-row-meta">
                  {l.academicTitle && <span>{l.academicTitle}</span>}
                  <span>{l.faculty}</span>
                  <span>{l.studyProgram}</span>
                </span>
                {l.bio && <span className="lecturer-row-bio">{l.bio}</span>}
              </span>
              <span className="lecturer-row-cta">
                Lihat jadwal <Icon name="arrowRight" size={16} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
