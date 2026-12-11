import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getNotifications, markNotificationRead } from '../api';
import { formatDateTime } from '../utils/format';

// Daftar notifikasi. Klik notifikasi yang belum dibaca untuk menandainya dibaca.
export default function Notifications() {
  const { refreshUnread } = useOutletContext() || {};
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getNotifications()
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleRead(n) {
    if (n.isRead) return;
    try {
      await markNotificationRead(n.id);
    } catch (err) {
      setError(err.message);
    }
    setReloadKey((k) => k + 1);
    refreshUnread?.(); // perbarui penghitung di navbar
  }

  return (
    <section>
      <header className="page-head">
        <h1>Notifikasi</h1>
        <p>Klik notifikasi yang belum dibaca untuk menandainya.</p>
      </header>
      {loading && items.length === 0 && <p>Memuat...</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Belum ada notifikasi.</p>}

      <ul className="notification-list">
        {items.map((n) => (
          <li
            key={n.id}
            className={`card${n.isRead ? '' : ' unread'}`}
            onClick={() => handleRead(n)}
            style={{ cursor: n.isRead ? 'default' : 'pointer' }}
          >
            <span className="notif-dot" aria-hidden="true" />
            <span className="notif-text">
              {n.message}
              <small>{formatDateTime(n.createdAt)}</small>
            </span>
            {!n.isRead && <span className="sr-only">Belum dibaca</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
