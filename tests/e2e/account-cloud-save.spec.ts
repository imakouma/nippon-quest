import { expect, test, type BrowserContext } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import type { CloudSlot } from '../../src/core/state/cloudProtocol';

async function mockAccount(context: BrowserContext, account: { owner: string | null; slots: CloudSlot[] }) {
  await context.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === '/api/account/session')
      return route.fulfill({ json: { userId: account.owner, providers: ['google'] } });
    if (path === '/api/auth/sign-out') {
      account.owner = null;
      return route.fulfill({ json: { success: true } });
    }
    if (!account.owner || request.headers()['x-nq-owner'] !== account.owner)
      return route.fulfill({ status: 401, json: {} });
    if (path === '/api/account/slots') return route.fulfill({ json: account.slots });
    const slot = Number(path.split('/').at(-1));
    if (request.method() === 'PUT') {
      const input = request.postDataJSON();
      const current = account.slots.find((s) => s.slot === slot);
      if ((current?.revision ?? 0) !== input.revision) return route.fulfill({ status: 409, json: {} });
      const saved = { ...input, slot, revision: input.revision + 1 };
      account.slots = [...account.slots.filter((s) => s.slot !== slot), saved];
      return route.fulfill({ json: saved });
    }
    return route.fulfill({ status: 404, json: {} });
  });
}
test('保存ロックが使えない場合も、クラウドを変更せず端末で開始できる', async ({ page, context }) => {
  test.setTimeout(90_000);
  const state = createNewGame({ name: 'クラウド', grade: 3 });
  const account = {
    owner: 'lock-test' as string | null,
    slots: [{ slot: 1, revision: 1, state }] as CloudSlot[],
  };
  await mockAccount(context, account);
  await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'アカウント' });
  await expect(dialog).toBeVisible({ timeout: 30_000 });
  await dialog.getByRole('button', { name: /この.*端末.*遊/ }).click();
  await expect(page.getByRole('menuitem', { name: 'はじめから' })).toBeEnabled();
  await page.getByRole('menuitem', { name: 'はじめから' }).click();
  await expect(page.getByText(/セーブ/).first()).toBeVisible();
  expect(account.slots[0]?.state?.player.name).toBe('クラウド');
});
test('予備サイトでもGoogleでログインし、元のサイトで共有の冒険を開ける', async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(90_000);
  const state = createNewGame({ name: 'ハル', grade: 3 });
  const account = {
    owner: null as string | null,
    slots: [{ slot: 2 as const, revision: 1, mutation: crypto.randomUUID(), state }],
  };
  await mockAccount(context, account);
  const google = 'https://accounts.google.com/o/oauth2/v2/auth?prompt=select_account';
  await page.route('**/api/auth/sign-in/social', (route) => route.fulfill({ json: { url: google } }));
  const officialRequests: string[] = [];
  await page.route('https://nippon-quest-bay.vercel.app/**', (route) => {
    officialRequests.push(route.request().url());
    return route.abort();
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?account=1');
  const dialog = page.getByRole('dialog', { name: 'アカウント' });
  await expect(dialog).toBeVisible({ timeout: 30_000 });
  await expect(dialog.locator('.nq-account-signin')).toContainText(/Google.*(公式|こうしき).*(予備|よび)/);
  await expect(dialog.locator('.nq-account-note')).toContainText(/(端末|たんまつ).*サイト.*だけ/);
  const login = dialog.getByRole('button', { name: 'Googleでログイン' });
  await expect(login).toBeInViewport();
  await expect(login).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath('account-backup.png') });
  const origin = new URL(page.url()).origin;
  const callbackURL = origin + '/?account=1';
  await page.route(google, (route) => {
    account.owner = 'alice';
    return route.fulfill({ status: 302, headers: { location: callbackURL } });
  });
  const request = page.waitForRequest(origin + '/api/auth/sign-in/social');
  await login.click();
  expect((await request).postDataJSON()).toMatchObject({ provider: 'google', callbackURL });
  await expect(dialog.locator('.nq-account-slot')).toHaveCount(3, { timeout: 30_000 });
  await expect(dialog.locator('.nq-account-slot').nth(1)).toContainText('ハル');
  expect(new URL(page.url()).origin).toBe(origin);
  expect(officialRequests).toEqual([]);
});
test('未設定のログインを成功扱いにせず、ゲストプレイを維持する', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/account/session', (route) =>
    route.fulfill({ status: 503, json: { error: 'unconfigured' } }),
  );
  await page.goto('/?account=1');
  const dialog = page.getByRole('dialog', { name: 'アカウント' });
  await expect(dialog).toBeVisible({ timeout: 30_000 });
  await expect(dialog.getByRole('button', { name: 'LINEでログイン' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Googleでログイン' })).toBeDisabled();
  await expect(dialog).toContainText(/(接続|せつぞく).*できません.*(端末|たんまつ)/);
  await page.screenshot({ path: testInfo.outputPath('account-unconfigured.png') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitem', { name: 'はじめから' })).toBeEnabled();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole('menuitem', { name: 'アカウント', exact: true })).toHaveCount(0);
  const googleIcon = page.getByRole('button', { name: 'Googleでログイン', exact: true });
  await expect(googleIcon).toBeInViewport();
  await googleIcon.press('Enter');
  await expect(dialog.getByRole('button', { name: 'もどる' })).toBeInViewport();
  await expect(dialog.getByRole('button', { name: 'Googleでログイン' })).toBeInViewport();
  await expect(dialog.locator('.nq-account-body').getByRole('button', { name: /再読|さいよ/ })).toHaveCount(
    0,
  );
  const reload = dialog.locator('header').getByRole('button', { name: /再読|さいよ/ });
  await expect(reload).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('account-narrow.png') });
  await Promise.all([page.waitForEvent('framenavigated'), reload.click()]);
  await expect(dialog.getByRole('button', { name: 'Googleでログイン' })).toBeDisabled();
  expect(errors).toEqual([]);
});
test('ゲストの冒険を確認して引き継ぎ、別ブラウザで復元し、ログアウトでゲストへ戻る', async ({
  page,
  context,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const account = { owner: null as string | null, slots: [] as CloudSlot[] };
  await mockAccount(context, account);
  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: 'はじめから' })).toBeEnabled({ timeout: 30_000 });
  const state = createNewGame({ name: 'ハル', grade: 3 });
  state.player.gold = 123;
  await page.evaluate(async (serialized) => {
    const state: unknown = JSON.parse(serialized);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('nihonquest');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(state, 'save:1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, JSON.stringify(state));
  account.owner = 'alice';
  await page.goto('/?account=1');
  const dialog = page.getByRole('dialog', { name: 'アカウント' });
  await expect(dialog).toBeVisible();
  const importButton = dialog.getByRole('button', { name: /この.*ぼうけん.*つぐ|この.*冒険.*継/ });
  await importButton.click();
  expect(account.slots).toHaveLength(0);
  await expect(dialog.getByRole('button', { name: 'やめる' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(importButton).toBeFocused();
  expect(account.slots).toHaveLength(0);
  await importButton.click();
  await dialog.getByRole('button', { name: /はい/ }).click();
  await expect.poll(() => account.slots[0]?.state?.player.gold).toBe(123);
  await expect(dialog.locator('.nq-account-slot').first()).toContainText('ハル');
  await dialog.locator('.nq-account-body').evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.screenshot({ path: testInfo.outputPath('account-linked-save.png') });
  const sameBrowser = await context.newPage();
  await sameBrowser.goto(new URL('/?account=1', page.url()).href);
  await expect(sameBrowser.getByRole('dialog')).toContainText('ほかの タブ', { timeout: 30_000 });
  await sameBrowser.getByRole('button', { name: 'もどる' }).click();
  await expect(sameBrowser.getByRole('menuitem', { name: 'はじめから' })).toBeDisabled();
  await expect(sameBrowser.getByRole('menuitem', { name: 'つづきから' })).toBeDisabled();
  await sameBrowser.close();
  const other = await browser.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block' });
  await mockAccount(other, account);
  const otherPage = await other.newPage();
  await otherPage.goto(new URL('/?account=1', page.url()).href);
  await expect(otherPage.getByRole('dialog').locator('.nq-account-slot').first()).toContainText('ハル', {
    timeout: 30_000,
  });
  await otherPage.getByRole('button', { name: 'もどる', exact: true }).click();
  await otherPage.getByRole('menuitem', { name: 'つづきから' }).click();
  const cloudSlot = otherPage.getByRole('button', { name: /^スロット 1/ });
  await expect(cloudSlot).toContainText('ハル');
  await expect(cloudSlot.getByRole('img', { name: 'Google連携' })).toBeVisible();
  await expect(cloudSlot).not.toContainText('Google');
  await expect(cloudSlot).not.toContainText('★');
  const slotRows = otherPage.getByRole('dialog', { name: 'セーブスロット' });
  const heights = await slotRows
    .getByRole('button', { name: /^スロット/ })
    .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height));
  expect(new Set(heights).size).toBe(1);
  await other.close();
  await dialog.getByRole('button', { name: 'ログアウト', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled();
  expect(account.owner).toBeNull();
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await expect(page.getByRole('button', { name: /^スロット 1/ })).toContainText(/ハル.*なし/);
});

test('起動リトライは遅い認証応答を待ち、ゲスト進行をアカウントへ混ぜない', async ({ page, context }) => {
  test.setTimeout(90_000);
  const cloud = createNewGame({ name: 'クラウド', grade: 3 });
  const account = {
    owner: 'alice',
    slots: [{ slot: 1 as const, revision: 1, mutation: crypto.randomUUID(), state: cloud }],
  };
  await mockAccount(context, account);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let waiting = false;
  await page.route('**/api/account/session', async (route) => {
    waiting = true;
    await gate;
    await route.fulfill({ json: { userId: 'alice', providers: ['google'] } });
  });
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'nq:retry-title-action',
      JSON.stringify({ type: 'continue', slot: 1, owner: 'alice' }),
    );
  });
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT' && request.url().includes('/api/account/slots/'))
      writes.push(request.postDataJSON().state?.player.name);
  });
  await page.goto('/');
  await expect.poll(() => waiting).toBe(true);
  await expect(page.getByRole('menuitem', { name: 'はじめから' })).toBeDisabled({ timeout: 30_000 });
  expect(writes).toEqual([]);
  release();
  await expect.poll(() => writes.length, { timeout: 60_000 }).toBeGreaterThan(0);
  expect(writes.every((name) => name === 'クラウド')).toBe(true);
});

test('Googleの接続失敗を説明して再試行でき、Tabが画面の外へ移らない', async ({ page, context }) => {
  await mockAccount(context, { owner: null, slots: [] });
  let attempts = 0;
  await page.route('**/api/auth/sign-in/social', async (route) => {
    attempts++;
    await route.fulfill({ status: 503, json: {} });
  });
  await page.goto('/?account=1');
  const dialog = page.getByRole('dialog');
  const login = dialog.getByRole('button', { name: 'Googleでログイン' });
  await login.click();
  await expect(dialog.getByRole('alert')).toContainText('Google');
  await expect(login).toBeEnabled();
  await login.click();
  await expect.poll(() => attempts).toBe(2);
  await expect(dialog.locator('summary')).toHaveCount(0);
  await login.focus();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'もどる' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(login).toBeFocused();
});

test('競合の上書きと未送信のログアウトを確認し、キャンセルでは冒険を変えない', async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(90_000);
  const local = createNewGame({ name: 'ハル', grade: 3 });
  const cloud = createNewGame({ name: 'ソラ', grade: 3 });
  const account = {
    owner: 'alice' as string | null,
    slots: [{ slot: 1 as const, revision: 2, mutation: crypto.randomUUID(), state: cloud }],
  };
  await mockAccount(context, account);
  await page.route('**/api/account/slots/2', (route) => route.fulfill({ status: 503, json: {} }));
  await page.goto('/?account=1');
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(async (serialized) => {
    const state: unknown = JSON.parse(serialized);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('nihonquest');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('accounts', 'readwrite');
      for (const slot of [1, 2])
        tx.objectStore('accounts').put(
          {
            revision: slot === 1 ? 1 : 0,
            mutation: crypto.randomUUID(),
            dirty: true,
            state,
            backup: null,
          },
          `account:alice:slot:${slot}`,
        );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, JSON.stringify(local));
  account.owner = 'alice';
  await page.goto('/?account=1');
  const dialog = page.getByRole('dialog');
  const conflict = dialog.locator('.nq-account-slot-conflict');
  await expect(conflict).toContainText('ハル');
  await expect(conflict).toContainText('ソラ');
  await expect(dialog.locator('.nq-account-slot-pending')).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath('account-conflict.png') });
  const useCloud = dialog.getByRole('button', { name: /サーバーの.*データを/ });
  await useCloud.click();
  await expect(dialog.getByRole('button', { name: 'やめる' })).toBeFocused();
  await expect(dialog.locator('.nq-account-confirm')).toContainText('ソラ');
  await expect(dialog.locator('.nq-account-confirm')).toContainText('ハル');
  await page.keyboard.press('Escape');
  await expect(useCloud).toBeFocused();
  await expect(conflict).toBeVisible();
  const logout = dialog.getByRole('button', { name: 'ログアウト', exact: true });
  await logout.click();
  await expect(dialog.getByRole('button', { name: 'やめる' })).toBeFocused();
  expect(account.owner).toBe('alice');
  await page.keyboard.press('Escape');
  await expect(logout).toBeFocused();
  await useCloud.click();
  await dialog.getByRole('button', { name: /はい/ }).click();
  await expect(conflict).toHaveCount(0);
  await expect(dialog.locator('.nq-account-slot').first()).toContainText('ソラ');
  await expect(dialog.locator('.nq-account-slot-pending')).toHaveCount(1);
  await expect(dialog.getByRole('status')).toContainText(/切|き/);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(dialog.getByRole('button', { name: /同期|どうき/ })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'もどる' })).toBeInViewport();
  await expect(dialog.locator('.nq-account-slot-pending')).toHaveCount(1);
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await expect(logout).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('account-saves-narrow.png') });
  await expect(dialog.getByRole('button', { name: /ダウンロード/ })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: /アカウントを.*さくじょ|アカウントを.*削除/ })).toHaveCount(
    0,
  );
  expect(account.owner).toBe('alice');
});

test('タイトルのGoogleアイコンから直接Google認証へ進む', async ({ page, context }) => {
  await mockAccount(context, { owner: null, slots: [] });
  const googleUrl = 'https://accounts.google.com/o/oauth2/v2/auth?prompt=select_account';
  await page.route('**/api/auth/sign-in/social', (route) => route.fulfill({ json: { url: googleUrl } }));
  await page.route('https://accounts.google.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Google account chooser</h1>' }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Googleでログイン', exact: true }).click();
  await expect(page).toHaveURL(googleUrl);
});
