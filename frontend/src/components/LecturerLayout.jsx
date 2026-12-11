import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import useUnreadCount from './useUnreadCount';

export default function LecturerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, refreshUnread] = useUnreadCount();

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
          <NavLink to="/lecturer/slots">Kelola Slot</NavLink>{' '}
          <NavLink to="/lecturer/notifications">Notifikasi{unread > 0 ? ` (${unread})` : ''}</NavLink>
        </nav>
        <span>{user.name}</span>
        <button type="button" onClick={handleLogout}>Logout</button>
      </header>
      <main className="layout-main">
        <Outlet context={{ refreshUnread }} />
      </main>
    </div>
  );
}
