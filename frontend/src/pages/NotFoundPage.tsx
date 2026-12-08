import { Link } from 'react-router-dom';

export function NotFoundPage(): React.JSX.Element {
  return (
    <div className="empty-state">
      <h1>Page not found</h1>
      <Link to="/" className="btn btn-primary">
        Go to my notes
      </Link>
    </div>
  );
}
