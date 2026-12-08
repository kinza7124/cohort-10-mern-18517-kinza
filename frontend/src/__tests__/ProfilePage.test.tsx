import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../api/auth';
import * as notesApi from '../api/notes';
import { AuthProvider } from '../context/AuthContext';
import { ProfilePage } from '../pages/ProfilePage';
import { makeNote, renderAt, testUser } from './testUtils';

jest.mock('../api/auth');
jest.mock('../api/notes');
const mockedAuth = jest.mocked(authApi);
const mockedNotes = jest.mocked(notesApi);

describe('ProfilePage', () => {
  afterEach(() => jest.resetAllMocks());

  it('shows user details and note stats, and logs out', async () => {
    mockedAuth.fetchCurrentUser.mockResolvedValue(testUser);
    mockedNotes.listNotes.mockResolvedValue([makeNote(), makeNote({ id: 2 })]);
    mockedAuth.logout.mockResolvedValue(undefined);
    renderAt(
      <AuthProvider>
        <ProfilePage />
      </AuthProvider>,
      { route: '/profile', path: '/profile' },
    );

    expect(await screen.findByRole('heading', { name: 'Kinza' })).toBeInTheDocument();
    expect(screen.getAllByText('kinza@example.com').length).toBeGreaterThan(0);
    expect(await screen.findByText('2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(await screen.findByText('Login screen')).toBeInTheDocument();
    expect(mockedAuth.logout).toHaveBeenCalled();
  });
});
