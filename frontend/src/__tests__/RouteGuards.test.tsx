import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as authApi from '../api/auth';
import { ApiError } from '../api/client';
import { ProtectedRoute, PublicOnlyRoute } from '../components/RouteGuards';
import { AuthProvider } from '../context/AuthContext';
import { testUser } from './testUtils';

jest.mock('../api/auth');
const mockedAuth = jest.mocked(authApi);

function renderRoutes(start: string): void {
  render(
    <MemoryRouter initialEntries={[start]}>
      <AuthProvider>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<p>Login screen</p>} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<p>Dashboard screen</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('route guards', () => {
  afterEach(() => jest.resetAllMocks());

  it('sends anonymous visitors to the login page', async () => {
    mockedAuth.fetchCurrentUser.mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
    renderRoutes('/');
    expect(await screen.findByText('Login screen')).toBeInTheDocument();
  });

  it('sends signed-in users away from the login page', async () => {
    mockedAuth.fetchCurrentUser.mockResolvedValue(testUser);
    renderRoutes('/login');
    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
  });

  it('shows a spinner while the session is being checked', () => {
    mockedAuth.fetchCurrentUser.mockReturnValue(new Promise(() => undefined));
    renderRoutes('/');
    expect(screen.getByRole('status')).toHaveTextContent('Checking your session…');
  });
});
