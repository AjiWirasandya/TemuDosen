import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function LecturerLayout() {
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
          <NavLink to="/lecturer" end>Permintaan Masuk</NavLink>{' '}
          <NavLink to="/lecturer/slots">Kelola Slot</NavLink>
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
