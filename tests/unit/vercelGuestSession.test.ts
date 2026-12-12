import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function unconfiguredApi(environment: string) {
  vi.stubEnv('VERCEL_ENV', environment);
  vi.stubEnv('DATABASE_URL', undefined);
  vi.stubEnv('BETTER_AUTH_SECRET', undefined);
  return (await import('../../server/runtime')).api;
}

describe('unconfigured Vercel account runtime', () => {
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
});
