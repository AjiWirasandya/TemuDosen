import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

// Sementara untuk Tahap 1: sekadar bukti redirect role + tombol Logout. Diganti di Tahap 2.
export default function PlaceholderHome({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <main>
      <h1>{title}</h1>
      <p>Halo, {user.name} ({user.role})</p>
      <button type="button" onClick={handleLogout}>Logout</button>
    </main>
  );
}
