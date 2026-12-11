import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="layout">
      <header className="layout-header">
        <strong>Temu Dosen</strong>
        <nav>
          <NavLink to="/student" end>Daftar Dosen</NavLink>{' '}
          <NavLink to="/student/reservations">Reservasi Saya</NavLink>
        </nav>
        <span>{user.name}</span>
        <button type="button" onClick={handleLogout}>Logout</button>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
