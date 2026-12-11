import { useNavigate } from 'react-router-dom';
import AppShell from './AppShell';
import { useAuth } from '../auth/AuthContext';
import useUnreadCount from './useUnreadCount';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, refreshUnread] = useUnreadCount();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <AppShell
      user={user}
      roleLabel="Mahasiswa"
      onLogout={handleLogout}
      outletContext={{ refreshUnread }}
      items={[
        { to: '/student', label: 'Daftar Dosen', icon: 'users', end: true },
        { to: '/student/reservations', label: 'Reservasi Saya', icon: 'calendar' },
        { to: '/student/notifications', label: 'Notifikasi', icon: 'bell', count: unread },
      ]}
    />
  );
}
