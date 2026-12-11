import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthIntro from '../components/AuthIntro';
import { useAuth } from '../auth/AuthContext';
import { homeFor } from '../auth/roles';

export default function Login() {
  const { user, loading, login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sudah login -> langsung ke halaman sesuai role.
  if (!loading && user && homeFor(user.role)) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      const home = homeFor(loggedIn.role);
      if (!home) {
        logout();
        setError('Role akun tidak dikenali.');
        return;
      }
      navigate(home, { replace: true });
    } catch (err) {
      setError(err.message); // pesan dari backend sudah berbahasa Indonesia
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <AuthIntro />

      <form className="login-form" onSubmit={handleSubmit}>
        <h2>Masuk</h2>
        <p>Gunakan email dan password akunmu.</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <p role="alert" className="form-error">{error}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>

        <p className="auth-switch">
          Belum punya akun? <Link to="/register">Daftar</Link>
        </p>
      </form>
    </main>
  );
}
