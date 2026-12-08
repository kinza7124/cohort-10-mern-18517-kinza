import { CalendarDays, FileText, LogOut, Mail, PenLine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { listNotes } from '../api/notes';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatRelative } from '../utils/html';
import { initials } from '../utils/user';

interface NoteStats {
  total: number;
  lastEdited: string | null;
}

export function ProfilePage(): React.JSX.Element {
  useDocumentTitle('Profile');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [stats, setStats] = useState<NoteStats | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async (): Promise<void> => {
      try {
        const notes = await listNotes(undefined, controller.signal);
        const lastEdited = notes.reduce<string | null>(
          (latest, note) => (latest === null || note.updatedAt > latest ? note.updatedAt : latest),
          null,
        );
        setStats({ total: notes.length, lastEdited });
      } catch {
        // Stats are a nice-to-have; the profile still works without them.
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  const handleLogout = async (): Promise<void> => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  if (!user) return <></>;

  return (
    <section className="page page-narrow">
      <header className="page-header">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Profile</h1>
        </div>
      </header>

      <div className="profile-hero card">
        <span className="avatar avatar-xl" aria-hidden="true">
          {initials(user.name)}
        </span>
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
        </div>
      </div>

      <dl className="stat-grid">
        <div className="stat card">
          <dt>
            <FileText size={16} aria-hidden="true" /> Notes
          </dt>
          <dd>{stats ? stats.total : '—'}</dd>
        </div>
        <div className="stat card">
          <dt>
            <PenLine size={16} aria-hidden="true" /> Last edit
          </dt>
          <dd>{stats?.lastEdited ? formatRelative(stats.lastEdited) : '—'}</dd>
        </div>
        <div className="stat card">
          <dt>
            <CalendarDays size={16} aria-hidden="true" /> Member since
          </dt>
          <dd>{new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</dd>
        </div>
      </dl>

      <div className="card settings-card">
        <h3>Account details</h3>
        <div className="settings-row">
          <Mail size={18} aria-hidden="true" />
          <div>
            <span className="settings-label">Email</span>
            <span>{user.email}</span>
          </div>
        </div>
        <div className="settings-row">
          <CalendarDays size={18} aria-hidden="true" />
          <div>
            <span className="settings-label">Joined</span>
            <span>{formatDate(user.createdAt)}</span>
          </div>
        </div>
        <div className="settings-footer">
          <div>
            <strong>Log out</strong>
            <span className="muted">End your session on this device.</span>
          </div>
          <button type="button" className="btn btn-danger-outline" onClick={() => void handleLogout()} disabled={loggingOut}>
            <LogOut size={18} aria-hidden="true" />
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </div>
    </section>
  );
}
