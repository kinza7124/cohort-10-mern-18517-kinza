import { FilePlus2, Plus, Search, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { errorMessage } from '../api/client';
import { deleteNote, listNotes } from '../api/notes';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NoteCard, NoteCardSkeleton } from '../components/NoteCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Note } from '../types';

const SEARCH_DELAY_MS = 300;

type SortOrder = 'updated' | 'created' | 'title';

const SORTERS: Record<SortOrder, (a: Note, b: Note) => number> = {
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  created: (a, b) => b.createdAt.localeCompare(a.createdAt),
  title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
};

function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage(): React.JSX.Element {
  useDocumentTitle('All notes');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOrder>('updated');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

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

  // Press "/" anywhere on the page to jump to search.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest('input, textarea, select, [contenteditable="true"]');
      if (event.key === '/' && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const sortedNotes = useMemo(() => [...notes].sort(SORTERS[sort]), [notes, sort]);

  const confirmDelete = useCallback(async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteNote(pendingDelete.id);
      setNotes((current) => current.filter((note) => note.id !== pendingDelete.id));
      showToast('Note deleted');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }, [pendingDelete, showToast]);

  const cancelDelete = useCallback(() => setPendingDelete(null), []);

  const renderBody = (): React.JSX.Element => {
    if (loading && notes.length === 0) {
      return (
        <div className="note-grid" role="status" aria-label="Loading notes">
          {Array.from({ length: 6 }, (_, i) => (
            <NoteCardSkeleton key={i} />
          ))}
        </div>
      );
    }
    if (error && notes.length === 0) {
      return (
        <div className="alert alert-error alert-row" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </button>
        </div>
      );
    }
    if (notes.length === 0) {
      return query ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            <SearchX size={28} />
          </span>
          <h2>No notes match “{query}”</h2>
          <p>Try a different word, or clear the search to see all notes.</p>
          <button type="button" className="btn btn-secondary" onClick={() => setSearch('')}>
            Clear search
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            <FilePlus2 size={28} />
          </span>
          <h2>You have no notes yet.</h2>
          <p>Notes you create will show up here.</p>
          <Link to="/notes/new" className="btn btn-primary">
            <Plus size={18} aria-hidden="true" />
            Write your first note
          </Link>
        </div>
      );
    }
    return (
      <ul className="note-grid" aria-label="Notes">
        {sortedNotes.map((note) => (
          <li key={note.id}>
            <NoteCard note={note} onRequestDelete={setPendingDelete} />
          </li>
        ))}
      </ul>
    );
  };

  const firstName = user?.name.trim().split(/\s+/)[0];
  const countLabel = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}${query ? ' found' : ''}`;

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </p>
          <h1>All notes</h1>
        </div>
        <Link to="/notes/new" className="btn btn-primary hide-mobile">
          <Plus size={18} aria-hidden="true" />
          New note
        </Link>
      </header>

      <div className="toolbar-row">
        <div className="search-field">
          <Search size={18} className="search-icon" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            placeholder="Search notes"
            aria-label="Search notes"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search ? (
            <button type="button" className="icon-btn icon-btn-sm" onClick={() => setSearch('')} aria-label="Clear search">
              <X size={16} aria-hidden="true" />
            </button>
          ) : (
            <kbd aria-hidden="true">/</kbd>
          )}
        </div>
        <label className="sort-field">
          <span className="sr-only">Sort notes</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
            <option value="updated">Last edited</option>
            <option value="created">Date created</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </label>
      </div>

      {!loading && notes.length > 0 && <p className="result-count">{countLabel}</p>}
      {renderBody()}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this note?"
        description={`“${pendingDelete?.title ?? ''}” will be permanently deleted. This can’t be undone.`}
        confirmLabel="Delete note"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={cancelDelete}
      />
    </section>
  );
}
