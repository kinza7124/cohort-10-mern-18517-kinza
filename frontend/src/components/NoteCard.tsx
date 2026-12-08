import { Clock, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Note } from '../types';
import { formatDate, formatRelative, htmlToText } from '../utils/html';

export interface NoteCardProps {
  note: Note;
  onRequestDelete: (note: Note) => void;
}

export function NoteCard({ note, onRequestDelete }: NoteCardProps): React.JSX.Element {
  const preview = htmlToText(note.content, 220, ' · ');

  return (
    <article className="note-card">
      <Link to={`/notes/${note.id}`} className="note-card-link">
        <h2>{note.title}</h2>
        <p className={preview ? 'note-preview' : 'note-preview is-empty'}>{preview || 'No content yet'}</p>
      </Link>
      <footer>
        <time dateTime={note.updatedAt} title={`Edited ${formatDate(note.updatedAt)}`}>
          <Clock size={14} aria-hidden="true" />
          {formatRelative(note.updatedAt)}
        </time>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          onClick={() => onRequestDelete(note)}
          aria-label={`Delete note ${note.title}`}
          title="Delete"
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </footer>
    </article>
  );
}

export function NoteCardSkeleton(): React.JSX.Element {
  return (
    <div className="note-card note-card-skeleton" aria-hidden="true">
      <span className="skeleton skeleton-title" />
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line short" />
    </div>
  );
}
