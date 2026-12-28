import { afterEach, expect, it, vi } from 'vitest';
import { loadConfigFromFile } from 'vite';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function start(url: string) {
  vi.stubGlobal('location', new URL(url));
  const request = vi.fn(async () => Response.json({ userId: null, providers: ['google'] }));
  vi.stubGlobal('fetch', request);
  const { initializeAccount, accountSession } = await import('../../src/core/state/accountSession');
  const disk = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
  await Promise.all([initializeAccount(disk), initializeAccount(disk)]);
  return { request, session: accountSession() };
}

it('starts GitHub Pages as a guest without querying the missing account API', async () => {
  const { request, session } = await start('https://imakouma.github.io/nippon-quest/?account=1');
  expect(request).not.toHaveBeenCalled();
  expect(session).toEqual({ available: false, blocked: false, providers: [], saves: null });
});

it.each(['nippon-quest-bay.vercel.app', 'nippon-quest-95uf.vercel.app', 'github.io.example.org'])(
  'still checks the same-origin session once on %s',
  async (host) => {
    const { request, session } = await start(`https://${host}/nippon-quest/`);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      '/api/account/session',
      expect.objectContaining({ credentials: 'same-origin' }),
    );
    expect(session).toMatchObject({ available: true, providers: ['google'] });
  },
);

it.each([
  [undefined, undefined, 1],
  ['.cache/integrated-preview/test', undefined, 0],
  ['.cache/integrated-preview/test', 'http://localhost:8787', 1],
] as const)(
  'checks the account API only when supported (preview %s, proxy %s)',
  async (dir, proxy, count) => {
    vi.stubEnv('NQ_PREVIEW_BUILD_DIR', dir);
    vi.stubEnv('NQ_API_ORIGIN', proxy);
    const result = await loadConfigFromFile({ command: 'build', mode: 'production' }, 'vite.config.ts');
    const guestPreview = result!.config.define!['import.meta.env.NQ_GUEST_PREVIEW'];
    vi.stubEnv('NQ_GUEST_PREVIEW', guestPreview ? '1' : undefined);
    const { request } = await start('http://127.0.0.1:4174/');
    expect(request).toHaveBeenCalledTimes(count);
  },
);
