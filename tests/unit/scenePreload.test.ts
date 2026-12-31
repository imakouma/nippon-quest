// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { watchScenePreload } from '../../src/scenes/scenePreload';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('起動中に失敗した同一配信元のシーンJSだけを一度取り直し、再読込前に完了を待つ', async () => {
  let resolve!: () => void;
  const pending = new Promise<void>((done) => (resolve = done));
  const request = vi.fn(async () => ({ arrayBuffer: () => pending }));
  vi.stubGlobal('fetch', request);
  const finish = watchScenePreload('/nippon-quest/');
  const fail = (href: string, rel = 'modulepreload') => {
    const link = document.createElement('link');
    link.href = href;
    link.rel = rel;
    document.head.append(link);
    link.dispatchEvent(new Event('error'));
    link.remove();
  };
  const path = '/nippon-quest/assets/overworld-0taZjamW.js';
  fail('https://example.org' + path);
  fail('/assets/overworld-0taZjamW.js');
  fail(path, 'stylesheet');
  fail('/nippon-quest/assets/main-AAAA.js');
  expect(request).not.toHaveBeenCalled();
  fail(path);
  fail(path);
  expect(request).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledWith(
    new URL(path, location.href).href,
    expect.objectContaining({ cache: 'reload' }),
  );
  const ready = vi.fn();
  const wait = finish()?.then(ready);
  await Promise.resolve();
  expect(ready).not.toHaveBeenCalled();
  resolve();
  await wait;
  expect(ready).toHaveBeenCalledOnce();
  fail('/nippon-quest/assets/battle-H88N.js');
  expect(request).toHaveBeenCalledOnce();
});

it('取り直しに失敗しても既存の再読み込み処理へ進める', async () => {
  const request = vi.fn().mockRejectedValue(new TypeError('offline'));
  vi.stubGlobal('fetch', request);
  const finish = watchScenePreload('/');
  const link = document.createElement('link');
  link.href = '/assets/battle-ab_c-D.js';
  link.rel = 'modulepreload';
  document.head.append(link);
  link.dispatchEvent(new Event('error'));
  link.remove();
  await finish();
  expect(request).toHaveBeenCalledOnce();
});
