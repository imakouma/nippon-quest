import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { stripRuby } from '../../src/ui/ruby';

const root = new URL('../../', import.meta.url);
const indexHtml = readFileSync(new URL('index.html', root), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('public/manifest.webmanifest', root), 'utf8')) as {
  id?: string;
  start_url: string;
  scope: string;
  icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
};
const serviceWorker = readFileSync(new URL('public/sw.js', root), 'utf8');

describe('PWA package', () => {
  it('タイトル画面、ブラウザ、ホーム画面でゲーム名が一致する', () => {
    const title = stripRuby(ja.title);
    expect(title).toBe('日本クエスト');
    expect(indexHtml).toContain(`<title>${title}</title>`);
    expect(indexHtml).toContain(`name="apple-mobile-web-app-title" content="${title}"`);
    expect(manifest).toMatchObject({ name: title, short_name: title });
  });

  it('keeps install URLs relative to the deployment directory', () => {
    expect(manifest.id).toBe('./');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.icons.every((icon) => !icon.src.startsWith('/'))).toBe(true);
    expect(indexHtml).toContain('href="%BASE_URL%manifest.webmanifest"');
  });

  it('ships install icons for Android and iOS home screens', () => {
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: '192x192', type: 'image/png' }),
        expect.objectContaining({ sizes: '512x512', type: 'image/png' }),
      ]),
    );
    expect(existsSync(new URL('public/icons/icon-192.png', root))).toBe(true);
    expect(existsSync(new URL('public/icons/icon-512.png', root))).toBe(true);
    expect(existsSync(new URL('public/icons/apple-touch-icon.png', root))).toBe(true);
    expect(indexHtml).toContain('rel="apple-touch-icon"');
  });

  it('caches the app shell and falls back to it for offline navigation', () => {
    expect(serviceWorker).toContain('caches.open(APP_CACHE)');
    expect(serviceWorker).toContain('cache.addAll(APP_SHELL)');
    expect(serviceWorker).toContain("fetch(APP_ROOT, { cache: 'reload' })");
    expect(serviceWorker).toContain('extractShellUrls');
    expect(serviceWorker).toContain("request.mode === 'navigate'");
    expect(serviceWorker).toContain('caches.match(APP_ROOT)');
  });
});

function workerFetch(fetch: typeof globalThis.fetch, caches: Pick<CacheStorage, 'open' | 'match'>) {
  let onFetch!: (event: unknown) => void;
  runInNewContext(serviceWorker, {
    URL,
    Response,
    fetch,
    caches,
    self: {
      location: { origin: 'https://game.example' },
      registration: { scope: 'https://game.example/play/' },
      addEventListener(name: string, handler: typeof onFetch) {
        if (name === 'fetch') onFetch = handler;
      },
    },
  });
  return (request: { url: string; mode: string }) => {
    const respondWith = vi.fn<(response: Promise<Response>) => void>();
    const waitUntil = vi.fn<(task: Promise<void>) => void>();
    onFetch({ request: { ...request, method: 'GET', headers: new Headers() }, respondWith, waitUntil });
    return { response: respondWith.mock.calls[0]![0], lifetime: waitUntil.mock.calls[0]?.[0] };
  };
}

describe('service worker fetch responses', () => {
  it.each([false, true])(
    'serves a network image while its cache write is pending (failure=%s)',
    async (fail) => {
      let finish!: () => void;
      const pending = new Promise<void>((resolve, reject) => {
        finish = () => (fail ? reject(new Error('quota exceeded')) : resolve());
      });
      const put = vi.fn((_request: Request, _copy: Response) => pending);
      const image = Object.defineProperty(new Response('pixels'), 'type', { value: 'basic' });
      const match = vi.fn();
      const dispatch = workerFetch(vi.fn().mockResolvedValue(image), {
        open: vi.fn().mockResolvedValue({ put }),
        match,
      });
      const result = dispatch({ url: 'https://game.example/play/hero.webp', mode: 'cors' });
      const delivered = vi.fn();
      void result.response.then(delivered);
      try {
        await new Promise<void>((resolve) => setImmediate(resolve));
        expect(put).toHaveBeenCalledTimes(1);
        expect(delivered).toHaveBeenCalledWith(image);
        expect(await image.text()).toBe('pixels');
        expect(await put.mock.calls[0]![1].text()).toBe('pixels');
        expect(result.lifetime).toBeDefined();
      } finally {
        finish();
      }
      await result.lifetime;
      expect(match).not.toHaveBeenCalled();
    },
  );

  it('uses a cached image and the cached shell for offline navigation', async () => {
    const image = new Response('image');
    const shell = new Response('shell');
    const match = vi
      .fn()
      .mockResolvedValueOnce(image)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(shell);
    const open = vi.fn();
    const dispatch = workerFetch(vi.fn().mockRejectedValue(new Error('offline')), { open, match });
    expect(await dispatch({ url: 'https://game.example/play/hero.webp', mode: 'cors' }).response).toBe(image);
    expect(await dispatch({ url: 'https://game.example/play/field', mode: 'navigate' }).response).toBe(shell);
    expect(match).toHaveBeenLastCalledWith('https://game.example/play/');
    expect(open).not.toHaveBeenCalled();
  });
});
