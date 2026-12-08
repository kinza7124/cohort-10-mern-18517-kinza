import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../api/auth';
import { ApiError } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { renderAt, testUser } from './testUtils';

jest.mock('../api/auth');
const mockedAuth = jest.mocked(authApi);

function renderLogin(): void {
  renderAt(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
    { route: '/login', path: '/login' },
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockedAuth.fetchCurrentUser.mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
  });

  afterEach(() => jest.resetAllMocks());

  it('shows validation errors without calling the API', async () => {
    renderLogin();
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mockedAuth.login).not.toHaveBeenCalled();
  });

  it('logs in and redirects to the dashboard', async () => {
    mockedAuth.login.mockResolvedValue(testUser);
    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), ' kinza@example.com ');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
    expect(mockedAuth.login).toHaveBeenCalledWith('kinza@example.com', 'secret123');
  });

  it('shows the server error when credentials are wrong', async () => {
    mockedAuth.login.mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password'));
    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), 'kinza@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled());
  });
});
