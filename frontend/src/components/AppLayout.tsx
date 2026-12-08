import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function AppLayout(): React.JSX.Element {
  const { user } = useAuth();
  const initial = user?.name.trim().charAt(0).toUpperCase() ?? '?';

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={24} height={24} />
          Notes
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>
            My notes
          </NavLink>
          <NavLink to="/profile" className="profile-link" aria-label="Profile">
            <span className="avatar" aria-hidden="true">
              {initial}
            </span>
            <span className="profile-name">{user?.name}</span>
          </NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
