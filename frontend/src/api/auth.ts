import type { User } from '../types';
import { apiRequest } from './client';

interface UserResponse {
  user: User;
}

export async function fetchCurrentUser(): Promise<User> {
  const { user } = await apiRequest<UserResponse>('/auth/me', { skipUnauthorizedHandler: true });
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  const { user } = await apiRequest<UserResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipUnauthorizedHandler: true,
  });
  return user;
}

export async function signup(name: string, email: string, password: string): Promise<User> {
  const { user } = await apiRequest<UserResponse>('/auth/signup', {
    method: 'POST',
    body: { name, email, password },
  });
  return user;
}

export async function logout(): Promise<void> {
  await apiRequest<void>('/auth/logout', { method: 'POST' });
}
