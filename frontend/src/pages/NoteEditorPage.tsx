import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { createNote, getNote, updateNote } from '../api/notes';
import { RichTextEditor } from '../components/RichTextEditor';
import { Spinner } from '../components/Spinner';
import { formatDate } from '../utils/html';
import { validateNoteTitle } from '../utils/validation';

export function NoteEditorPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const noteId = id ? Number(id) : null;
  const isNew = noteId === null;
  const invalidId = noteId !== null && (!Number.isInteger(noteId) || noteId <= 0);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isNew && !invalidId);
  const [loadError, setLoadError] = useState<string | null>(invalidId ? 'This note does not exist.' : null);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (noteId === null || invalidId) return;

    const controller = new AbortController();
    const load = async (): Promise<void> => {
      try {
        const note = await getNote(noteId, controller.signal);
        setTitle(note.title);
        setContent(note.content);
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const error = validateNoteTitle(title);
    setTitleError(error);
    setSaveError(null);
    if (error) return;

    setSaving(true);
    try {
      const input = { title: title.trim(), content };
      if (noteId === null) {
        await createNote(input);
      } else {
        await updateNote(noteId, input);
      }
      navigate('/');
    } catch (err) {
      setSaveError(errorMessage(err));
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading note…" />;

  if (loadError) {
    return (
      <div className="empty-state">
        <div className="alert alert-error" role="alert">
          {loadError}
        </div>
        <Link to="/" className="btn btn-ghost">
          Back to notes
        </Link>
      </div>
    );
  }

  return (
    <form className="note-editor" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <div className="page-header">
        <h1>{isNew ? 'New note' : 'Edit note'}</h1>
        {updatedAt && <span className="muted">Last edited {formatDate(updatedAt)}</span>}
      </div>
      {saveError && (
        <div className="alert alert-error" role="alert">
          {saveError}
        </div>
      )}
      <div className="field">
        <label htmlFor="note-title">Title</label>
        <input
          id="note-title"
          className="title-input"
          placeholder="Give your note a title"
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={titleError ? true : undefined}
          aria-describedby={titleError ? 'note-title-error' : undefined}
          autoFocus={isNew}
        />
        {titleError && (
          <p id="note-title-error" className="field-error">
            {titleError}
          </p>
        )}
      </div>
      <RichTextEditor initialContent={content} onChange={setContent} label="Note content" />
      <div className="editor-actions">
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/')} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save note'}
        </button>
      </div>
    </form>
  );
}
