import { useNavigate } from 'react-router-dom';
import AppShell from './AppShell';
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
    <AppShell
      user={user}
      roleLabel="Dosen"
      onLogout={handleLogout}
      outletContext={{ refreshUnread }}
      items={[
        { to: '/lecturer', label: 'Permintaan Masuk', icon: 'inbox', end: true },
        { to: '/lecturer/slots', label: 'Kelola Slot', icon: 'clock' },
        { to: '/lecturer/notifications', label: 'Notifikasi', icon: 'bell', count: unread },
      ]}
    />
  );
}
