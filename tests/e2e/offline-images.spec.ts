import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('本番用の画像はオンラインで表示でき、保存後はオフラインでも読める', async ({ page, context }) => {
  test.skip(process.env.E2E_USE_DEV_SERVER === '1', 'Service Worker は配信用ビルドで登録される');
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await page.evaluate(async () => {
    const previous = await caches.open('nihonquest-app-v8');
    await previous.put('./story/aomori/paper/9.webp', new Response('retired'));
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 20_000 })
    .toBe(true);

  expect(await page.evaluate(() => caches.has('nihonquest-app-v8'))).toBe(false);
  const portrait = './assets/questions/eigo/apple.png';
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
  expect(Math.max(online.width, online.height)).toBe(128);
  await expect
    .poll(() => page.evaluate(async (path) => Boolean(await caches.match(path)), portrait))
    .toBe(true);
  await context.setOffline(true);
  expect(await readImage()).toEqual(online);
});
