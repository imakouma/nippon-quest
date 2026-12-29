import { expect, test } from '@playwright/test';

test('ゲーム本体の読込中も起動状態を表示し、起動後に消える', async ({ page }) => {
  test.setTimeout(120_000);
  let releaseModule!: () => void;
  const gate = new Promise<void>((resolve) => {
    releaseModule = resolve;
  });
  await page.route(
    (url) => url.pathname === '/src/main.ts' || /^\/assets\/main-[^/]+\.js$/.test(url.pathname),
    async (route) => {
      await gate;
      await route.continue();
    },
  );
  await page.goto('/', { waitUntil: 'commit' });
  try {
    await expect(page.getByRole('status', { name: 'ゲームを じゅんびしているよ' })).toBeVisible({
      timeout: 15_000,
    });
  } finally {
    releaseModule();
  }
  await expect(page.getByRole('status', { name: 'ゲームを じゅんびしているよ' })).toHaveCount(0, {
    timeout: 60_000,
  });
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 60_000 });
});

test('主人公の基本歩行画像を待つ間にも戦闘用の見た目を取得する', async ({ page }) => {
  test.setTimeout(120_000);
  let releaseWalk!: () => void;
  const walkGate = new Promise<void>((resolve) => {
    releaseWalk = resolve;
  });
  await page.route('**/protagonist-walk-hd.png', async (route) => {
    await walkGate;
    await route.continue();
  });
  const battleStyle = page.waitForRequest('**/protagonist-battle-style-0.png', { timeout: 60_000 });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await battleStyle;
  } finally {
    releaseWalk();
  }
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 60_000 });
});

test('最初のフィールドのマップデータを待つ間はロード画面を保つ', async ({ page }) => {
  test.setTimeout(90_000);
  let releaseGround!: () => void;
  const gate = new Promise<void>((resolve) => {
    releaseGround = resolve;
  });
  const ground = /\/maps\/aomori-field\.json$/;
  await page.route(ground, async (route) => {
    await gate;
    await route.continue();
  });
  const requested = page.waitForRequest(ground, { timeout: 60_000 });
  try {
    await page.goto('/?debug=battle&battleView=side', { waitUntil: 'domcontentloaded' });
    await requested;
    await expect(page.locator('.nq-loading')).toBeVisible();
  } finally {
    releaseGround();
  }
  await expect(page.locator('.nq-loading')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('.nq-orchard-field canvas')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 30_000 });
});
