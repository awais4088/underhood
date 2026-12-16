import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, refreshSession } from './apiClient';
import { getAccessToken, onSessionExpired, setAccessToken } from './authSession';

const json = (status, body) =>
  Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
const pathOf = (call) => new URL(call[0]).pathname;
const tokenOf = (call) => call[1].headers.Authorization;

describe('apiClient sessions', () => {
  let fetchMock;
  let expired;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expired = vi.fn();
    onSessionExpired(expired);
    setAccessToken('old');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAccessToken(null);
  });

  it('sends the access token and the cookie', async () => {
    fetchMock.mockReturnValueOnce(json(200, []));
    await api.get('/languages');
    expect(tokenOf(fetchMock.mock.calls[0])).toBe('Bearer old');
    expect(fetchMock.mock.calls[0][1].credentials).toBe('same-origin');
  });

  it('refreshes an expired token once for concurrent requests, then retries each', async () => {
    let refreshCalls = 0;
    fetchMock.mockImplementation((url, init) => {
      const path = new URL(url).pathname;
      if (path === '/api/auth/refresh') {
        refreshCalls += 1;
        return json(200, { access_token: 'new', user: { id: 1 } });
      }
      if (init.headers.Authorization === 'Bearer old')
        return json(401, { code: 'token_expired', detail: 'x' });
      return json(200, { path });
    });

    const results = await Promise.all([api.get('/languages'), api.get('/health'), api.post('/x', {})]);

    expect(refreshCalls).toBe(1);
    expect(results.map((result) => result.path)).toEqual(['/api/languages', '/api/health', '/api/x']);
    expect(getAccessToken()).toBe('new');
    expect(expired).not.toHaveBeenCalled();
    const retries = fetchMock.mock.calls.filter((call) => tokenOf(call) === 'Bearer new');
    expect(retries).toHaveLength(3);
  });

  it('ends the session when the refresh is refused', async () => {
    fetchMock.mockImplementation((url) =>
      pathOf([url]) === '/api/auth/refresh'
        ? json(401, { code: 'session_expired', detail: 'x' })
        : json(401, { code: 'token_expired', detail: 'x' }),
    );
    await expect(api.get('/languages')).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
  });

  it('ends the session at once when the token is missing or invalid', async () => {
    fetchMock.mockReturnValueOnce(json(401, { code: 'auth_required', detail: 'x' }));
    await expect(api.get('/languages')).rejects.toMatchObject({ code: 'auth_required' });
    expect(expired).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the session for a wrong password (deleting the account)', async () => {
    fetchMock.mockReturnValueOnce(json(401, { code: 'invalid_credentials', detail: 'Wrong password.' }));
    await expect(api.deleteWithBody('/auth/me', { password: 'x' })).rejects.toMatchObject({
      code: 'invalid_credentials',
    });
    expect(expired).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe('old');
  });

  it('never refreshes or signs out for requests without authentication', async () => {
    fetchMock.mockReturnValueOnce(json(401, { code: 'invalid_credentials', detail: 'x' }));
    await expect(api.post('/auth/login', {}, { authenticate: false })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tokenOf(fetchMock.mock.calls[0])).toBeUndefined();
    expect(expired).not.toHaveBeenCalled();
  });

  it('shares one refresh between session restore and API calls', async () => {
    fetchMock.mockReturnValue(json(200, { access_token: 'restored', user: { id: 1 } }));
    const [first, second] = await Promise.all([refreshSession(), refreshSession()]);
    expect(first).toBe(second);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
