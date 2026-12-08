import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './Spinner';

/** Only lets signed-in users through; everyone else goes to the login page. */
export function ProtectedRoute(): React.JSX.Element {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session…" fullPage />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Keeps signed-in users away from the login and sign-up pages. */
export function PublicOnlyRoute(): React.JSX.Element {
  const { status } = useAuth();

  if (status === 'loading') return <Spinner label="Checking your session…" fullPage />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
