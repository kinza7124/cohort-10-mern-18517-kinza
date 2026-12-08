import { ArrowLeft, Check, Clock, Type } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { createNote, getNote, updateNote } from '../api/notes';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { RichTextEditor } from '../components/RichTextEditor';
import { Spinner } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatRelative, wordCount } from '../utils/html';
import { validateNoteTitle } from '../utils/validation';

export function NoteEditorPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const noteId = id ? Number(id) : null;
  const isNew = noteId === null;
  const invalidId = noteId !== null && (!Number.isInteger(noteId) || noteId <= 0);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState({ title: '', content: '' });
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isNew && !invalidId);
  const [loadError, setLoadError] = useState<string | null>(invalidId ? 'This note does not exist.' : null);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const dirty = title !== saved.title || content !== saved.content;
  useDocumentTitle(isNew ? 'New note' : saved.title || 'Edit note');

  useEffect(() => {
    if (noteId === null || invalidId) return;

    const controller = new AbortController();
    const load = async (): Promise<void> => {
      try {
        const note = await getNote(noteId, controller.signal);
        setTitle(note.title);
        setContent(note.content);
        setSaved({ title: note.title, content: note.content });
        setUpdatedAt(note.updatedAt);
      } catch (err) {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(err));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [noteId, invalidId]);

  // Ctrl/Cmd + S saves instead of opening the browser's "save page" dialog.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty || saving) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty, saving]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (saving) return;
    const error = validateNoteTitle(title);
    setTitleError(error);
    setSaveError(null);
    if (error) return;

    setSaving(true);
    try {
      const input = { title: title.trim(), content };
      if (noteId === null) {
        await createNote(input);
        showToast('Note created');
      } else {
        await updateNote(noteId, input);
        showToast('Changes saved');
      }
      navigate('/');
    } catch (err) {
      setSaveError(errorMessage(err));
      setSaving(false);
    }
  };

  const leave = useCallback(() => navigate('/'), [navigate]);
  const handleCancel = (): void => {
    if (dirty) setConfirmingDiscard(true);
    else leave();
  };
  const keepEditing = useCallback(() => setConfirmingDiscard(false), []);

  if (loading) return <Spinner label="Loading note…" />;

  if (loadError) {
    return (
      <div className="empty-state">
        <div className="alert alert-error" role="alert">
          {loadError}
        </div>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={18} aria-hidden="true" />
          Back to notes
        </Link>
      </div>
    );
  }

  const words = wordCount(content);
  let status: React.JSX.Element;
  if (saving) status = <span className="save-status">Saving…</span>;
  else if (dirty) status = <span className="save-status is-dirty">Unsaved changes</span>;
  else if (updatedAt)
    status = (
      <span className="save-status is-saved">
        <Check size={14} aria-hidden="true" /> Saved
      </span>
    );
  else status = <span className="save-status">New note</span>;

  return (
    <form ref={formRef} className="note-editor" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <div className="editor-header">
        <button type="button" className="btn btn-ghost btn-sm back-btn" onClick={handleCancel}>
          <ArrowLeft size={18} aria-hidden="true" />
          All notes
        </button>
        <div className="editor-header-actions">
          {status}
          <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving} title="Save (Ctrl+S)">
            {saving ? 'Saving…' : 'Save note'}
          </button>
        </div>
      </div>

      {saveError && (
        <div className="alert alert-error" role="alert">
          {saveError}
        </div>
      )}

      <div className="document">
        <div className="document-head">
          <label htmlFor="note-title" className="sr-only">
            Title
          </label>
          <input
            id="note-title"
            className="title-input"
            placeholder="Untitled note"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={titleError ? true : undefined}
            aria-describedby={titleError ? 'note-title-error' : undefined}
            autoFocus={isNew}
            autoComplete="off"
          />
          {titleError && (
            <p id="note-title-error" className="field-error">
              {titleError}
            </p>
          )}
          <div className="document-meta">
            {updatedAt && (
              <span>
                <Clock size={14} aria-hidden="true" /> Edited {formatRelative(updatedAt)}
              </span>
            )}
            <span>
              <Type size={14} aria-hidden="true" /> {words} {words === 1 ? 'word' : 'words'}
            </span>
          </div>
        </div>
        <RichTextEditor initialContent={content} onChange={setContent} label="Note content" />
      </div>

      <ConfirmDialog
        open={confirmingDiscard}
        title="Discard unsaved changes?"
        description="Your edits to this note will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={leave}
        onCancel={keepEditing}
      />
    </form>
  );
}
