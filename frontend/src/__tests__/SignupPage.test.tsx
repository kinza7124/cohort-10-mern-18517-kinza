import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../api/auth';
import { ApiError } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { SignupPage } from '../pages/SignupPage';
import { renderAt, testUser } from './testUtils';

jest.mock('../api/auth');
const mockedAuth = jest.mocked(authApi);

async function fillForm(password = 'secret123', confirm = password): Promise<void> {
  await userEvent.type(screen.getByLabelText('Name'), 'Kinza');
  await userEvent.type(screen.getByLabelText('Email'), 'kinza@example.com');
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.type(screen.getByLabelText('Confirm password'), confirm);
}

describe('SignupPage', () => {
  beforeEach(() => {
    mockedAuth.fetchCurrentUser.mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
    renderAt(
      <AuthProvider>
        <SignupPage />
      </AuthProvider>,
      { route: '/signup', path: '/signup' },
    );
  });

  afterEach(() => jest.resetAllMocks());

  it('requires matching passwords', async () => {
    await fillForm('secret123', 'secret124');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(mockedAuth.signup).not.toHaveBeenCalled();
  });

  it('creates the account and goes to the dashboard', async () => {
    mockedAuth.signup.mockResolvedValue(testUser);
    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
    expect(mockedAuth.signup).toHaveBeenCalledWith('Kinza', 'kinza@example.com', 'secret123');
  });

  it('shows a conflict error from the server', async () => {
    mockedAuth.signup.mockRejectedValue(new ApiError(409, 'CONFLICT', 'An account with this email already exists'));
    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists');
  });
});
