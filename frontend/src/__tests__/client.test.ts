import { ApiError, apiRequest, errorMessage, setUnauthorizedHandler } from '../api/client';

function mockFetch(status: number, body?: unknown): jest.Mock {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: body === undefined ? jest.fn().mockRejectedValue(new SyntaxError('no body')) : jest.fn().mockResolvedValue(body),
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe('apiRequest', () => {
  afterEach(() => {
    setUnauthorizedHandler(null);
    jest.restoreAllMocks();
  });

  it('sends JSON with credentials and returns the parsed body', async () => {
    const fetchMock = mockFetch(201, { note: { id: 1 } });

    const result = await apiRequest<{ note: { id: number } }>('/notes', { method: 'POST', body: { title: 'x' } });

    expect(result.note.id).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/notes',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'x' }),
      }),
    );
  });

  it('returns undefined for 204 responses', async () => {
    mockFetch(204);
    await expect(apiRequest('/notes/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('throws an ApiError with the server message and field errors', async () => {
    mockFetch(400, {
      error: { code: 'VALIDATION_ERROR', message: 'Title is required', details: [{ field: 'title', message: 'Title is required' }] },
    });

    const error = (await apiRequest('/notes').catch((e: unknown) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Title is required');
    expect(error.fieldErrors).toEqual([{ field: 'title', message: 'Title is required' }]);
  });

  it('calls the unauthorized handler on 401 unless told not to', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    mockFetch(401, { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });

    await expect(apiRequest('/notes')).rejects.toBeInstanceOf(ApiError);
    await expect(apiRequest('/auth/me', { skipUnauthorizedHandler: true })).rejects.toBeInstanceOf(ApiError);

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('turns network failures into a friendly ApiError', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    const error = (await apiRequest('/notes').catch((e: unknown) => e)) as ApiError;
    expect(error.code).toBe('NETWORK_ERROR');
  });

  it('errorMessage hides unexpected errors', () => {
    expect(errorMessage(new ApiError(409, 'CONFLICT', 'Email taken'))).toBe('Email taken');
    expect(errorMessage(new Error('stack trace'))).toBe('Something went wrong. Please try again.');
  });
});
