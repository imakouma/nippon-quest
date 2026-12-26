import { json } from './account-api';

export const backupOrigin = 'https://nippon-quest-95uf.vercel.app';
const officialOrigin = 'https://nippon-quest-bay.vercel.app';
const callback = '/api/auth/callback/google';
const signIn = '/api/auth/sign-in/social';
const accountPage = '/?account=1';
const marker = 'nq-backup.';
const authCookie = /^__Secure-better-auth\.(?:state|session_token|dont_remember)=/;
const allowed = new Set([
  'GET /api/account/session',
  'GET /api/account/slots',
  'PUT /api/account/slots/1',
  'PUT /api/account/slots/2',
  'PUT /api/account/slots/3',
  'POST /api/account/delete',
  'POST /api/auth/sign-out',
  'POST ' + signIn,
  'GET ' + callback,
]);

function redirect(path: string) {
  return new Response(null, {
    status: 303,
    headers: {
      location: backupOrigin + path,
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  });
}

function loginFailed() {
  return redirect(accountPage + '&error=login_failed');
}

// This is only a routing marker. Better Auth still verifies its original state,
// the browser's signed state cookie and PKCE on the registered Google callback.
function callbackParams(url: URL, unwrap: boolean) {
  const values = url.searchParams;
  const state = values.get('state');
  if (!state?.startsWith(marker) || !/^[A-Za-z0-9_-]{32}$/.test(state.slice(marker.length))) return;
  const params = new URLSearchParams({ state: unwrap ? state.slice(marker.length) : state });
  for (const key of ['state', 'code', 'error', 'iss']) {
    if (values.getAll(key).length > 1) return;
    const value = values.get(key);
    if (key !== 'state' && value) params.set(key, value);
  }
  if (params.has('code') === params.has('error')) return;
  return params;
}

export function returnToBackup(request: Request): Response | undefined {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== officialOrigin || url.pathname !== callback) return;
  if (!url.searchParams.getAll('state').some((value) => value.startsWith(marker))) return;
  const params = callbackParams(url, false);
  return params ? redirect(callback + '?' + params) : loginFailed();
}

function transferCookies(source: Response, target: Response) {
  for (const cookie of source.headers.getSetCookie()) {
    if (
      authCookie.test(cookie) &&
      !/;\s*domain=/i.test(cookie) &&
      /;\s*secure(?:;|$)/i.test(cookie) &&
      /;\s*httponly(?:;|$)/i.test(cookie)
    ) {
      target.headers.append('set-cookie', cookie);
    }
  }
  return target;
}

async function beginLogin(response: Response) {
  const result: unknown = await response.json();
  if (result && typeof result === 'object' && 'url' in result && typeof result.url === 'string') {
    const google = new URL(result.url);
    const state = google.searchParams.get('state');
    if (
      google.origin === 'https://accounts.google.com' &&
      google.searchParams.get('redirect_uri') === officialOrigin + callback &&
      state &&
      /^[A-Za-z0-9_-]{32}$/.test(state)
    ) {
      google.searchParams.set('state', marker + state);
      return transferCookies(response, json({ url: google.href, redirect: false }));
    }
  }
  return json({ error: 'unavailable' }, 503);
}

export async function relayBackupAccount(
  request: Request,
  send: (request: Request) => Promise<Response> = fetch,
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  if (url.origin !== backupOrigin || !allowed.has(method + ' ' + path))
    return json({ error: 'not_found' }, 404);
  const target = new URL(path, officialOrigin);
  const headers = new Headers();
  const cookies = request.headers
    .get('cookie')
    ?.split(/;\s*/)
    .filter((part) => authCookie.test(part))
    .join('; ');
  if (cookies) headers.set('cookie', cookies);
  const owner = request.headers.get('x-nq-owner');
  if (owner && path.startsWith('/api/account/')) headers.set('x-nq-owner', owner);
  let body: string | undefined;

  if (path === callback) {
    const params = callbackParams(url, true);
    if (!params) return loginFailed();
    target.search = params.toString();
  } else if (method !== 'GET') {
    if (request.headers.get('origin') !== backupOrigin) return json({ error: 'origin' }, 403);
    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json')
      return json({ error: 'content_type' }, 415);
    headers.set('origin', officialOrigin);
    headers.set('content-type', 'application/json');
    if (path === signIn) {
      const input: unknown = await request.json().catch(() => null);
      if (!input || typeof input !== 'object' || !('provider' in input) || input.provider !== 'google')
        return json({ error: 'provider' }, 400);
      const callbackURL = officialOrigin + accountPage;
      body = JSON.stringify({
        provider: 'google',
        callbackURL,
        errorCallbackURL: callbackURL,
        disableRedirect: true,
      });
    } else body = method === 'PUT' ? await request.text() : '{}';
  }

  try {
    const response = await send(
      new Request(target, {
        method,
        headers,
        body,
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(path === callback ? 20000 : 8500),
      }),
    );
    if (path === callback) {
      const success =
        [302, 303].includes(response.status) &&
        response.headers.get('location') === officialOrigin + accountPage &&
        response.headers
          .getSetCookie()
          .some((value) => /^__Secure-better-auth\.session_token=[^;]/.test(value));
      return success ? transferCookies(response, redirect(accountPage)) : loginFailed();
    }
    if (response.status >= 300 && response.status < 400) return json({ error: 'unavailable' }, 503);
    if (path === signIn && response.ok) return await beginLogin(response);
    if (!response.headers.get('content-type')?.startsWith('application/json'))
      return json({ error: 'unavailable' }, 503);
    return transferCookies(response, json(await response.json(), response.status));
  } catch {
    return path === callback ? loginFailed() : json({ error: 'unavailable' }, 503);
  }
}
