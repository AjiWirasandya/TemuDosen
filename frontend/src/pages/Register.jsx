import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { homeFor } from '../auth/roles';
import AuthIntro from '../components/AuthIntro';

const THIS_YEAR = new Date().getFullYear();

const EMPTY = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  department: '',
  studyProgram: '',
  // mahasiswa
  studentNumber: '',
  academicYear: String(THIS_YEAR),
  // dosen
  lecturerNumber: '',
  academicTitle: '',
  bio: '',
  registrationCode: '',
};

export default function Register() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sudah login -> langsung ke halaman sesuai role.
  if (!loading && user && homeFor(user.role)) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  const isStudent = role === 'student';

  function field(name) {
    return {
      id: name,
      name,
      value: form[name],
      onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi password tidak sama.');
      return;
    }

    const common = {
      role,
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      department: form.department.trim(),
      studyProgram: form.studyProgram.trim(),
    };
    const payload = isStudent
      ? { ...common, studentNumber: form.studentNumber.trim(), academicYear: Number(form.academicYear) }
      : {
          ...common,
          lecturerNumber: form.lecturerNumber.trim(),
          academicTitle: form.academicTitle.trim(),
          bio: form.bio.trim() || undefined,
          registrationCode: form.registrationCode,
        };

    setSubmitting(true);
    try {
      const created = await register(payload);
      navigate(homeFor(created.role) || '/', { replace: true });
    } catch (err) {
      setError(err.message); // 400 data tidak valid, 403 kode dosen salah, 409 email/NIM sudah terdaftar
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <AuthIntro />

      <form className="login-form register-form" onSubmit={handleSubmit}>
        <h2>Daftar</h2>
        <p>Buat akun untuk mulai memakai Temu Dosen.</p>

        <div className="role-toggle" role="group" aria-label="Daftar sebagai">
          <button
            type="button"
            aria-pressed={isStudent}
            className={isStudent ? 'active' : undefined}
            onClick={() => setRole('student')}
          >
            Mahasiswa
          </button>
          <button
            type="button"
            aria-pressed={!isStudent}
            className={!isStudent ? 'active' : undefined}
            onClick={() => setRole('lecturer')}
          >
            Dosen
          </button>
        </div>

        <label htmlFor="name">Nama lengkap</label>
        <input {...field('name')} autoComplete="name" required minLength={3} />

        <label htmlFor="email">Email</label>
        <input {...field('email')} type="email" autoComplete="email" required />

        <div className="field-row">
          <div>
            <label htmlFor="password">Password</label>
            <input {...field('password')} type="password" autoComplete="new-password" required minLength={6} />
          </div>
          <div>
            <label htmlFor="confirmPassword">Ulangi password</label>
            <input {...field('confirmPassword')} type="password" autoComplete="new-password" required />
          </div>
        </div>

        {isStudent ? (
          <div className="field-row">
            <div>
              <label htmlFor="studentNumber">NIM</label>
              <input {...field('studentNumber')} required />
            </div>
            <div>
              <label htmlFor="academicYear">Angkatan</label>
              <input {...field('academicYear')} type="number" min="1990" max={THIS_YEAR} required />
            </div>
          </div>
        ) : (
          <div className="field-row">
            <div>
              <label htmlFor="lecturerNumber">NIP / NIDN</label>
              <input {...field('lecturerNumber')} required />
            </div>
            <div>
              <label htmlFor="academicTitle">Gelar</label>
              <input {...field('academicTitle')} placeholder="Dr., M.Kom." required />
            </div>
          </div>
        )}

        <div className="field-row">
          <div>
            <label htmlFor="department">Jurusan</label>
            <input {...field('department')} placeholder="Informatika" required />
          </div>
          <div>
            <label htmlFor="studyProgram">Program studi</label>
            <input {...field('studyProgram')} placeholder="Teknik Informatika" required />
          </div>
        </div>

        {!isStudent && (
          <>
            <label htmlFor="bio">Bidang keahlian (opsional)</label>
            <textarea {...field('bio')} rows={2} placeholder="Contoh: Rekayasa perangkat lunak, basis data" />

            <label htmlFor="registrationCode">Kode pendaftaran dosen</label>
            <input {...field('registrationCode')} type="password" autoComplete="off" required />
            <small className="field-help">Kode diberikan oleh pengelola sistem, hanya untuk dosen.</small>
          </>
        )}

        {error && <p role="alert" className="form-error">{error}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Mendaftarkan...' : `Daftar sebagai ${isStudent ? 'mahasiswa' : 'dosen'}`}
        </button>

        <p className="auth-switch">
          Sudah punya akun? <Link to="/login">Masuk</Link>
        </p>
      </form>
    </main>
  );
}
