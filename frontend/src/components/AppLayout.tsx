import { FileText, LogOut, Plus, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/user';
import { Logo } from './Logo';

export function AppLayout(): React.JSX.Element {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async (): Promise<void> => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link to="/" className="brand">
          <Logo />
          <span>Notes</span>
        </Link>
        <Link to="/notes/new" className="btn btn-primary btn-block">
          <Plus size={18} aria-hidden="true" />
          New note
        </Link>
        <nav aria-label="Main" className="sidebar-nav">
          <NavLink to="/" end>
            <FileText size={18} aria-hidden="true" />
            All notes
          </NavLink>
          <NavLink to="/profile">
            <UserRound size={18} aria-hidden="true" />
            Profile
          </NavLink>
        </nav>
        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {initials(user?.name)}
          </span>
          <div className="sidebar-user-text">
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </aside>

      <header className="topbar">
        <Link to="/" className="brand">
          <Logo size={26} />
          <span>Notes</span>
        </Link>
        <div className="topbar-actions">
          <Link to="/notes/new" className="icon-btn icon-btn-primary" aria-label="New note">
            <Plus size={20} aria-hidden="true" />
          </Link>
          <Link to="/profile" className="avatar avatar-link" aria-label="Profile">
            {initials(user?.name)}
          </Link>
        </div>
      </header>

      <main id="main" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
