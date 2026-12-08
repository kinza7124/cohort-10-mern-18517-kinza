import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Note } from '../types';
import { formatDate, htmlToText } from '../utils/html';

export interface NoteCardProps {
  note: Note;
  onDelete: (id: number) => Promise<void>;
}

export function NoteCard({ note, onDelete }: NoteCardProps): React.JSX.Element {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const preview = htmlToText(note.content);

  const handleDelete = async (): Promise<void> => {
    setDeleting(true);
    try {
      await onDelete(note.id);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <article className="note-card">
      <Link to={`/notes/${note.id}`} className="note-card-body">
        <h2>{note.title}</h2>
        <p className={preview ? 'note-preview' : 'note-preview empty'}>{preview || 'No content yet'}</p>
      </Link>
      <footer>
        <time dateTime={note.updatedAt}>Edited {formatDate(note.updatedAt)}</time>
        {confirming ? (
          <span className="confirm-delete">
            <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleDelete()} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Confirm delete'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)} disabled={deleting}>
              Keep
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setConfirming(true)}
            aria-label={`Delete note ${note.title}`}
          >
            Delete
          </button>
        )}
      </footer>
    </article>
  );
}
