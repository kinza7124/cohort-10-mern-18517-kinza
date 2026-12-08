import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../api/auth';
import { AuthProvider } from '../context/AuthContext';
import { ProfilePage } from '../pages/ProfilePage';
import { renderAt, testUser } from './testUtils';

jest.mock('../api/auth');
const mockedAuth = jest.mocked(authApi);

describe('ProfilePage', () => {
  afterEach(() => jest.resetAllMocks());

  it('shows user details and logs out', async () => {
    mockedAuth.fetchCurrentUser.mockResolvedValue(testUser);
    mockedAuth.logout.mockResolvedValue(undefined);
    renderAt(
      <AuthProvider>
        <ProfilePage />
      </AuthProvider>,
      { route: '/profile', path: '/profile' },
    );

    expect(await screen.findByRole('heading', { name: 'Kinza' })).toBeInTheDocument();
    expect(screen.getByText('kinza@example.com')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(await screen.findByText('Login screen')).toBeInTheDocument();
    expect(mockedAuth.logout).toHaveBeenCalled();
  });
});
