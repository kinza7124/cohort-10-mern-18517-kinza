import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage(): React.JSX.Element {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">
        <FileQuestion size={28} />
      </span>
      <h1>Page not found</h1>
      <p>The page you are looking for doesn’t exist or was moved.</p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={18} aria-hidden="true" />
        Back to my notes
      </Link>
    </div>
  );
}
