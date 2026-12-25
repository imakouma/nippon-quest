import { afterEach, describe, expect, it, vi } from 'vitest';

const backup = 'https://nippon-quest-95uf.vercel.app';

afterEach(() => {
  vi.doUnmock('../../server/auth');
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
  it('answers the preview session check as a guest', async () => {
    const api = await unconfiguredApi('preview');
    const response = await api(new Request('https://preview.example/api/account/session'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ userId: null, providers: [] });
  });

  it('keeps production sessions and Preview cloud saves unavailable without credentials', async () => {
    const production = await unconfiguredApi('production');
    expect((await production(new Request('https://game.example/api/account/session'))).status).toBe(503);
    const preview = await unconfiguredApi('preview');
    expect((await preview(new Request('https://preview.example/api/account/slots'))).status).toBe(503);
  });

  it('serves a no-store guest session only on the exact backup origin in production', async () => {
    const api = await unconfiguredApi('production');
    const response = await api(new Request(`${backup}/api/account/session`));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ userId: null, providers: [], guestOnly: true });
    for (const origin of [`${backup}.example`, 'https://nippon-quest-bay.vercel.app']) {
      const request = new Request(`${origin}/api/account/session`, {
        headers: { 'x-forwarded-host': new URL(backup).host },
      });
      expect((await api(request)).status).toBe(503);
    }
  });

  it('does not pretend to support authentication or cloud saves on the guest site', async () => {
    const api = await unconfiguredApi('production');
    for (const [method, path] of [
      ['POST', 'account/session'],
      ['POST', 'auth/sign-in/social'],
      ['GET', 'account/slots'],
      ['PUT', 'account/slots/1'],
    ]) {
      const response = await api(new Request(`${backup}/api/${path}`, { method }));
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: 'unconfigured' });
    }
  });

  it('does not mask a partially configured backup', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('DATABASE_URL', 'postgres://localhost/test');
    vi.stubEnv('BETTER_AUTH_SECRET', undefined);
    const { api } = await import('../../server/runtime');
    expect((await api(new Request(`${backup}/api/account/session`))).status).toBe(503);
  });

  it('keeps normal account access if the backup is configured', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('NQ_ORIGIN', backup);
    vi.stubEnv('DATABASE_URL', 'postgres://localhost/test');
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-with-at-least-thirty-two-characters');
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-secret');
    vi.doMock('../../server/auth', () => ({
      createAuth: () => ({ api: { getSession: async () => null } }),
    }));
    const { api } = await import('../../server/runtime');
    const response = await api(new Request(`${backup}/api/account/session`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ userId: null, providers: ['google'] });
  });
});
