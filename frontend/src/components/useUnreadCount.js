import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getNotifications } from '../api';

// Jumlah notifikasi belum dibaca untuk navbar. Dimuat ulang setiap pindah halaman.
export default function useUnreadCount() {
  const location = useLocation();
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    getNotifications()
      .then((data) => setCount(data.filter((n) => !n.isRead).length))
      .catch(() => {}); // penghitung bukan bagian penting; abaikan error
  }, []);

  useEffect(() => {
    refresh();
  }, [location.pathname, refresh]);

  return [count, refresh];
}
