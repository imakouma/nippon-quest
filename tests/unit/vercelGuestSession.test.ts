import { afterEach, describe, expect, it, vi } from 'vitest';

const backup = 'https://nippon-quest-95uf.vercel.app';
const official = 'https://nippon-quest-bay.vercel.app';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function unconfiguredApi(environment: string) {
  vi.stubEnv('VERCEL_ENV', environment);
  vi.stubEnv('DATABASE_URL', undefined);
  vi.stubEnv('BETTER_AUTH_SECRET', undefined);
  return (await import('../../server/runtime')).api;
}

describe('Vercel account runtime', () => {
  it('keeps previews isolated and does not hide a missing production configuration', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    const preview = await unconfiguredApi('preview');
    const response = await preview(new Request('https://preview.example/api/account/session'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ userId: null, providers: [] });
    expect((await preview(new Request(backup + '/api/account/slots'))).status).toBe(503);
    const api = await unconfiguredApi('production');
    for (const origin of [official, backup + '.example', 'https://game.example']) {
      const request = new Request(origin + '/api/account/session', {
        headers: { 'x-forwarded-host': new URL(backup).host },
      });
      expect((await api(request)).status).toBe(503);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it('uses the official account service on the exact backup origin, even through the Vercel rewrite', async () => {
    const session = { userId: 'owner', providers: ['google'] };
    const send = vi.fn(async (request: Request) => {
      expect(request.url).toBe(official + '/api/account/session');
      expect(request.headers.get('cookie')).toBe('__Secure-better-auth.session_token=signed');
      expect(request.headers.has('authorization')).toBe(false);
      expect(request.headers.has('x-forwarded-host')).toBe(false);
      expect(request.redirect).toBe('manual');
      return Response.json(session);
    });
    vi.stubGlobal('fetch', send);
    await unconfiguredApi('production');
    const handler = (await import('../../server/vercel-handler')).default;
    const response = await handler.fetch(
      new Request(backup + '/api/dispatch?nqPath=account/session&url=https://other.invalid/', {
        headers: {
          cookie: 'analytics=ignored; __Secure-better-auth.session_token=signed',
          authorization: 'ignored',
          'x-forwarded-host': 'other.invalid',
        },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(session);
    expect(send).toHaveBeenCalledOnce();
  });

  it('only relays the permitted methods and same-origin JSON writes', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    const api = await unconfiguredApi('production');
    for (const [method, path, origin, contentType, status] of [
      ['POST', 'account/session', backup, 'application/json', 404],
      ['GET', 'auth/sign-out', backup, 'application/json', 404],
      ['PUT', 'account/slots/4', backup, 'application/json', 404],
      ['POST', 'auth/sign-in/social', 'https://other.invalid', 'application/json', 403],
      ['POST', 'account/delete', official, 'application/json', 403],
      ['PUT', 'account/slots/1', '', 'application/json', 403],
      ['POST', 'auth/sign-out', backup, 'text/plain', 415],
    ] as const) {
      const response = await api(
        new Request(backup + '/api/' + path, { method, headers: { origin, 'content-type': contentType } }),
      );
      expect(response.status).toBe(status);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it('does not follow or return an unexpected redirect and never claims a failed sync succeeded', async () => {
    const api = await unconfiguredApi('production');
    const send = vi
      .fn()
      .mockResolvedValueOnce(Response.redirect('https://other.invalid'))
      .mockRejectedValue(new Error('private detail'));
    vi.stubGlobal('fetch', send);
    for (const path of ['account/session', 'account/slots']) {
      const res = await api(new Request(backup + '/api/' + path));
      expect(res.status).toBe(503);
      expect(res.headers.has('location')).toBe(false);
      expect(await res.json()).toEqual({ error: 'unavailable' });
    }
  });
});
