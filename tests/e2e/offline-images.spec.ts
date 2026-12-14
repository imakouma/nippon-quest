import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('本番用の画像はオンラインで表示でき、保存後はオフラインでも読める', async ({ page, context }) => {
  test.skip(process.env.E2E_USE_DEV_SERVER === '1', 'Service Worker は配信用ビルドで登録される');
  await page.goto('/');
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 20_000 })
    .toBe(true);

  const portrait = './assets/sprites/monsters/iwate-kagurabi.webp';
  const readImage = () =>
    page.evaluate(async (path) => {
      const response = await fetch(path, { cache: 'reload' });
      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);
      const image = { bytes: blob.size, width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return image;
    }, portrait);

  const handled = page.waitForResponse((response) => response.url().endsWith(portrait.slice(1)));
  const online = await readImage();
  expect((await handled).fromServiceWorker()).toBe(true);
  expect(Math.max(online.width, online.height)).toBe(768);
  await expect
    .poll(() => page.evaluate(async (path) => Boolean(await caches.match(path)), portrait))
    .toBe(true);
  await context.setOffline(true);
  expect(await readImage()).toEqual(online);
});
