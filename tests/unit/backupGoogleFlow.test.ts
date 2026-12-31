import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import type { Pool } from 'pg';
import { expect, it, vi } from 'vitest';
import { authOptions, privateProfile } from '../../server/auth';
import { relayBackupAccount, returnToBackup } from '../../server/backup-account';

const official = 'https://nippon-quest-bay.vercel.app';
const backup = 'https://nippon-quest-95uf.vercel.app';
const callback = '/api/auth/callback/google';

function browserCookie(response: Response, key: string) {
  const cookie = response.headers
    .getSetCookie()
    .find((c) => c.startsWith('__Secure-better-auth.' + key + '='));
  expect(cookie).toMatch(/; HttpOnly/i);
  expect(cookie).toMatch(/; Secure/i);
  expect(cookie).toMatch(/; SameSite=Lax/i);
  expect(cookie).not.toMatch(/; Domain=/i);
  return cookie!.split(';')[0]!;
}

async function googleFlow() {
  const options = authOptions({} as Pool, {
    NQ_ORIGIN: official,
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    GOOGLE_CLIENT_ID: 'test-google-id',
    GOOGLE_CLIENT_SECRET: 'test-google-secret',
  });
  const auth = betterAuth({
    ...options,
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    rateLimit: { enabled: false },
  });
  // Keep Better Auth's state, PKCE, account lookup and signed cookies real.
  const google = (await auth.$context).socialProviders.find((p) => p.id === 'google')!;
  const exchange = vi
    .spyOn(google, 'validateAuthorizationCode')
    .mockResolvedValue({ accessToken: 'test-access' });
  const sub = 'same-google-subject';
  vi.spyOn(google, 'getUserInfo').mockResolvedValue({ user: privateProfile('google', sub), data: { sub } });

  const send = async (request: Request) => {
    expect(new URL(request.url).origin).toBe(official);
    return returnToBackup(request) ?? auth.handler(request);
  };
  const visit = (request: Request) =>
    new URL(request.url).origin === backup ? relayBackupAccount(request, send) : send(request);

  async function start(site: string, cancel = false) {
    const callbackURL = site + '/?account=1';
    const response = await visit(
      new Request(site + '/api/auth/sign-in/social', {
        method: 'POST',
        headers: { origin: site, 'content-type': 'application/json' },
        body: JSON.stringify({
          provider: 'google',
          callbackURL,
          errorCallbackURL: callbackURL,
          disableRedirect: true,
        }),
      }),
    );
    expect(response.status).toBe(200);
    const authorization = new URL((await response.json()).url);
    expect(authorization.origin).toBe('https://accounts.google.com');
    expect(authorization.searchParams.get('redirect_uri')).toBe(official + callback);
    expect(authorization.searchParams.get('code_challenge_method')).toBe('S256');
    const state = authorization.searchParams.get('state')!;
    expect(state.startsWith('nq-backup.')).toBe(site === backup);
    const url = new URL(official + callback);
    if (cancel) url.searchParams.set('error', 'access_denied');
    else url.searchParams.set('code', 'test-code');
    url.searchParams.set('state', state);
    const cookie = browserCookie(response, 'state');
    const redirect = returnToBackup(new Request(url));
    if (site === official) {
      expect(redirect).toBeUndefined();
      return { url, cookie };
    }
    expect(redirect?.status).toBe(303);
    const target = new URL(redirect!.headers.get('location')!);
    expect(target.origin + target.pathname).toBe(backup + callback);
    return { url: target, cookie };
  }

  async function login(site: string) {
    const { url, cookie } = await start(site);
    const result = await visit(new Request(url, { headers: { cookie } }));
    expect(result.headers.get('location')).toBe(site + '/?account=1');
    if (site === backup) expect(result.status).toBe(303);
    const signed = browserCookie(result, 'session_token');
    const session = await auth.api.getSession({ headers: new Headers({ cookie: signed }) });
    expect(session?.user.id).toBeTruthy();
    return { ...session!, signed };
  }
  return { start, visit, login, exchange, auth };
}

it('signs into one Google account with distinct host-only sessions on both sites', async () => {
  const { login, exchange } = await googleFlow();
  const main = await login(official);
  const other = await login(backup);
  expect(other.user.id).toBe(main.user.id);
  expect(other.session.id).not.toBe(main.session.id);
  expect(exchange).toHaveBeenLastCalledWith(
    expect.objectContaining({ redirectURI: official + callback, codeVerifier: expect.any(String) }),
  );
});

it('signs out of the backup without ending the independent official session', async () => {
  const { login, visit, auth } = await googleFlow();
  const main = await login(official);
  const other = await login(backup);
  const result = await visit(
    new Request(backup + '/api/auth/sign-out', {
      method: 'POST',
      headers: { origin: backup, cookie: other.signed, 'content-type': 'application/json' },
      body: '{}',
    }),
  );
  expect(result.status).toBe(200);
  expect(browserCookie(result, 'session_token')).toBe('__Secure-better-auth.session_token=');
  const session = (cookie: string) => auth.api.getSession({ headers: new Headers({ cookie }) });
  expect(await session(other.signed)).toBeNull();
  expect((await session(main.signed))?.user.id).toBe(main.user.id);
});

it('rejects a backup callback with another browser’s state cookie before exchanging the code', async () => {
  const { start, visit, exchange } = await googleFlow();
  const { url } = await start(backup);
  const { cookie } = await start(backup);
  const failure = await visit(new Request(url, { headers: { cookie } }));
  expect(failure.status).toBe(303);
  expect(failure.headers.get('location')).toBe(backup + '/?account=1&error=login_failed');
  expect(failure.headers.getSetCookie().join(';')).not.toContain('session_token=');
  expect(exchange).not.toHaveBeenCalled();
});

it('consumes backup login state only once even if the original cookie is replayed', async () => {
  const { start, visit, exchange } = await googleFlow();
  const { url, cookie } = await start(backup);
  const finish = () => visit(new Request(url, { headers: { cookie } }));
  expect((await finish()).headers.get('location')).toBe(backup + '/?account=1');
  const replay = await finish();
  expect(replay.headers.get('location')).toBe(backup + '/?account=1&error=login_failed');
  expect(replay.headers.getSetCookie().join(';')).not.toContain('session_token=');
  expect(exchange).toHaveBeenCalledTimes(1);
});

it('returns a cancelled Google login to the backup without issuing a session', async () => {
  const { start, visit, exchange } = await googleFlow();
  const { url, cookie } = await start(backup, true);
  const cancelled = await visit(new Request(url, { headers: { cookie } }));
  expect(cancelled.status).toBe(303);
  expect(cancelled.headers.get('location')).toBe(backup + '/?account=1&error=login_failed');
  expect(cancelled.headers.getSetCookie().join(';')).not.toContain('session_token=');
  expect(exchange).not.toHaveBeenCalled();
});
