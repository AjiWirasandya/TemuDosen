import { NavLink, Outlet } from 'react-router-dom';
import Icon from './Icon';
import { initials } from '../utils/format';

// Kerangka halaman setelah login: sidebar (desktop) / bilah atas (HP).
// items: [{ to, label, icon, end?, count? }]
export default function AppShell({ user, roleLabel, items, onLogout, outletContext }) {
  const today = new Date();
  const weekday = today.toLocaleDateString('id-ID', { weekday: 'long' });
  const month = today.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return (
    <div className="shell">
      <aside className="shell-side">
        <div className="shell-brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Temu Dosen
        </div>

        <div className="today-card" aria-label={`Hari ini ${today.toLocaleDateString('id-ID')}`}>
          <span className="today-weekday">{weekday}</span>
          <span className="today-day">{today.getDate()}</span>
          <span className="today-month">{month}</span>
        </div>

        <nav className="shell-nav">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.count > 0 && <b className="nav-count" aria-label={`${item.count} belum dibaca`}>{item.count}</b>}
            </NavLink>
          ))}
        </nav>

        <div className="shell-user">
          <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
          <span className="shell-user-text">
            <strong>{user.name}</strong>
            <small>{roleLabel}</small>
          </span>
          <button type="button" className="icon-button" onClick={onLogout} title="Keluar" aria-label="Keluar">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main className="shell-main">
        <Outlet context={outletContext} />
      </main>
    </div>
  );
}
