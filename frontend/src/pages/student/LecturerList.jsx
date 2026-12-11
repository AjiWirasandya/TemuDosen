import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLecturers } from '../../api';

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
      <h1>Daftar Dosen</h1>

      <label htmlFor="search">Cari nama atau departemen</label>{' '}
      <input
        id="search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Contoh: Andi atau Informatika"
      />

      {loading && <p>Memuat...</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {!loading && !error && lecturers.length === 0 && <p>Dosen tidak ditemukan.</p>}

      <ul className="lecturer-list">
        {lecturers.map((l) => (
          <li key={l.id} className="card">
            <h2>{l.name}</h2>
            <p>{l.academicTitle}</p>
            <p>{l.department} · {l.studyProgram}</p>
            {l.bio && <p>{l.bio}</p>}
            <Link to={`/student/lecturers/${l.id}`}>Lihat jadwal</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
