import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { deleteNote, listNotes } from '../api/notes';
import { NoteCard } from '../components/NoteCard';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import type { Note } from '../types';

const SEARCH_DELAY_MS = 300;

export function DashboardPage(): React.JSX.Element {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Debounce typing so we do not hit the API on every keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const load = async (): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        setNotes(await listNotes(query || undefined, controller.signal));
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(errorMessage(err));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [query, reloadKey]);

  const handleDelete = useCallback(async (id: number): Promise<void> => {
    try {
      await deleteNote(id);
      setNotes((current) => current.filter((note) => note.id !== id));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  const renderBody = (): React.JSX.Element => {
    if (loading && notes.length === 0) return <Spinner label="Loading notes…" />;
    if (error && notes.length === 0) {
      return (
        <div className="alert alert-error" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </button>
        </div>
      );
    }
    if (notes.length === 0) {
      return query ? (
        <p className="empty-state">No notes match “{query}”.</p>
      ) : (
        <div className="empty-state">
          <p>You have no notes yet.</p>
          <Link to="/notes/new" className="btn btn-primary">
            Write your first note
          </Link>
        </div>
      );
    }
    return (
      <>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <ul className="note-grid" aria-label="Notes">
          {notes.map((note) => (
            <li key={note.id}>
              <NoteCard note={note} onDelete={handleDelete} />
            </li>
          ))}
        </ul>
      </>
    );
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>My notes</h1>
          <p className="muted">
            Hi {user?.name}, you have {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            {query ? ' matching your search' : ''}.
          </p>
        </div>
        <Link to="/notes/new" className="btn btn-primary">
          + New note
        </Link>
      </div>
      <input
        type="search"
        className="search"
        placeholder="Search notes…"
        aria-label="Search notes"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {renderBody()}
    </section>
  );
}
