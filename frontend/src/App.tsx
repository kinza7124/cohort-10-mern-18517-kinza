import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { Spinner } from './components/Spinner';
import { SignupPage } from './pages/SignupPage';

// The rich text editor is the heaviest dependency, so it is only downloaded when a note is opened.
const NoteEditorPage = lazy(async () => {
  const module = await import('./pages/NoteEditorPage');
  return { default: module.NoteEditorPage };
});

function EditorRoute(): React.JSX.Element {
  return (
    <Suspense fallback={<Spinner label="Loading editor…" />}>
      <NoteEditorPage />
    </Suspense>
  );
}

export function App(): React.JSX.Element {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/notes/new" element={<EditorRoute />} />
          <Route path="/notes/:id" element={<EditorRoute />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
