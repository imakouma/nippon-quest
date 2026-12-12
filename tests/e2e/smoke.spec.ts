import { expect, test } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

test('タイトル画面が立ち上がり、必要な初期データが読み込まれる', async ({ page }) => {
  const errors: string[] = [];
  const contentRequests: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/content/')) contentRequests.push(path);
  });
  await page.goto('/');
  await expect(page.locator('#game-root canvas')).toBeVisible({ timeout: 15_000 });
  // Boot が終わるとローディングが消える
  await expect(page.locator('.nq-loading')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('.nq-error')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => Boolean((window as unknown as { __nq?: unknown }).__nq)))
    .toBe(true);
  expect(errors.filter((e) => !e.includes('favicon'))).toEqual([]);
  expect(contentRequests).toEqual(
    expect.arrayContaining([
      '/content/i18n/ja.json',
      '/content/i18n/kanji-grades.json',
      '/content/i18n/proper-nouns.json',
    ]),
  );
  expect(
    contentRequests.filter((path) => path === '/content/content-bundle.json').length,
  ).toBeLessThanOrEqual(1);
  await expect
    .poll(() => page.evaluate(() => performance.getEntriesByName('nq:title-ready', 'mark').length))
    .toBe(1);
});

test('タイトル画面は全ゲームコンテンツの読込を待たない', async ({ page }) => {
  test.setTimeout(60_000);
  const requests: string[] = [];
  await page.route('**/content/content-bundle.json', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 5_000));
    await route.continue();
  });
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));

  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 3_000 });
  await expect.poll(() => requests.includes('/content/content-bundle.json')).toBe(true);
});

test('問題レビュー内で choice 問題を解くと採点結果を確認できる', async ({ page }) => {
  test.skip(process.env.E2E_PRODUCTION_BUILD === '1', '開発者専用画面は本番ビルドに含まれない');
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  await expect(page.locator('.nq-q-choice')).toBeVisible({ timeout: 20_000 });
  await page.locator('.nq-choice').first().click();
  await expect(page.getByRole('region', { name: 'テスト結果' }).locator('dd').first()).toBeVisible({
    timeout: 10_000,
  });
});

test('問題レビュー内の編集フォームに主要入力と選択肢操作の名前がある', async ({ page }) => {
  test.skip(process.env.E2E_PRODUCTION_BUILD === '1', '開発者専用画面は本番ビルドに含まれない');
  await page.goto('/playground.html?q=eigo.g3.alphabet-small.0002');
  for (const label of [
    '問題 ID',
    '問題タイプ',
    '教科',
    '学年',
    '単元コード',
    '制限時間・秒',
    '解説文',
    '問題文',
    '選択肢 1',
    '選択肢 1を正解にする',
  ]) {
    await expect(page.getByLabel(label, { exact: true })).toBeVisible({ timeout: 20_000 });
  }
  await expect(page.getByRole('button', { name: '選択肢 1を削除' })).toBeVisible();
});

test('タイトル画面でタブを切り替えても待機時間をプレイ時間に含めない', async ({ page }) => {
  const start = new Date('2026-10-08T00:00:00Z').getTime();
  await page.clock.setFixedTime(start);
  await page.goto('/');
  const newGame = page.getByRole('menuitem', { name: /はじめから/ });
  await expect(newGame).toBeVisible({ timeout: 30_000 });
  const visibility = (state: 'hidden' | 'visible') =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);

  await visibility('hidden');
  await visibility('visible');
  await page.clock.setFixedTime(start + 20_000);
  await newGame.click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await page.clock.setFixedTime(start + 23_000);
  await visibility('hidden');
  expect(await page.evaluate(() => window.__nq.registry.get('game').learning.playSecondsByDate)).toEqual({
    '2026-10-08': 3,
  });
});

test('問題データはタイトルでは取得せず、開始時に選択学年だけ取得する', async ({ page }) => {
  test.setTimeout(60_000);
  const requests: string[] = [];
  await page.route('**/content/questions-g1-bundle.json', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 20_000 });
  expect(requests.filter((path) => /questions-g\d-bundle\.json$/.test(path))).toEqual([]);

  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.nq-loading')).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => ({
        content: performance.getEntriesByName('nq:content-ready', 'mark').length,
        gameplay: performance.getEntriesByName('nq:gameplay-ready', 'mark').length,
      })),
    )
    .toEqual({ content: 1, gameplay: 1 });
  expect(requests.filter((path) => path === '/content/questions-g1-bundle.json')).toHaveLength(1);
  expect(requests).not.toContain('/content/questions-bundle.json');
  expect(requests.filter((path) => /questions-g[2-6]-bundle\.json$/.test(path))).toEqual([]);
});

test('保護者メニューで概念別学習状態と診断欄を確認できる', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  await page.getByRole('button', { name: 'メニュー' }).click({ timeout: 30_000 });
  const menu = page.getByRole('dialog', { name: 'メニュー' });
  await expect(menu).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'せってい', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'せってい' })
    .getByRole('button', { name: /ほごしゃ/ })
    .click();
  await page.getByLabel('あんしょうばんごう').fill('123456');
  await page.getByRole('button', { name: 'ひらく', exact: true }).click();

  await expect(
    page.getByRole('heading', {
      name: /^(?:知識|ちしき)・(?:技能|ぎのう)ごとの(?:学習状態|がくしゅうじょうたい)$/,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /^(?:知識|ちしき)グラフに(?:対応|たいおう)した(?:問題|もんだい)にこたえると(?:表示|ひょうじ)されます$/,
    ),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: /^つまずきの(?:候補|こうほ)$/ })).toBeVisible();
  await expect(page.getByText(/^しんだんできる (?:不正解|ふせいかい)は まだ ありません$/)).toBeVisible();

  const gradeSelect = page.getByRole('combobox', { name: /出題|しゅつだい/ });
  await expect(gradeSelect).toHaveValue('1');
  const gradeBundle = page.waitForResponse('**/content/questions-g6-bundle.json');
  await gradeSelect.selectOption('6');
  expect((await gradeBundle).ok()).toBe(true);
  await expect
    .poll(() =>
      page.evaluate(() => ({
        grade: window.__nq.registry.get('game').learning.grade,
        bankGrade: window.__nq.registry.get('bankGrade'),
        hasQuestions: window.__nq.registry.get('bank').size > 0,
      })),
    )
    .toMatchObject({ grade: 6, bankGrade: 6, hasQuestions: true });
  await expect(gradeSelect).toHaveValue('6');

  const exportButton = page.getByRole('button', { name: /^JSONを(?:表示|ひょうじ)$/ });
  const importButton = page.getByRole('button', { name: /^JSONを(?:読|よ)みこむ$/ });
  const importError = page.getByText(/^JSONを(?:読|よ)みこめませんでした$/);
  await exportButton.click();
  const jsonBox = page.getByLabel('セーブデータJSON');
  const state = JSON.parse(await jsonBox.inputValue()) as {
    progress: { currentMap: string; lastInn: { map: string; x: number; y: number } | null };
    learning: {
      grade: number;
      attempts: Record<string, unknown>[];
      conceptStates: Record<string, Record<string, unknown>>;
    };
  };
  const currentMap = state.progress.currentMap;
  state.progress.currentMap = 'missing-map';
  state.learning.grade = 1;
  await jsonBox.fill(JSON.stringify(state));
  await importButton.click();
  await expect(page.locator('.nq-parent-content')).toHaveCount(0, { timeout: 10_000 });
  await expect
    .poll(() => page.evaluate(() => window.__nq.registry.get('game').progress.currentMap))
    .toBe('aomori-field');
  expect(await page.evaluate(() => window.__nq.registry.get('bankGrade'))).toBe(1);

  state.progress.currentMap = currentMap;
  const menuButton = page.getByRole('button', { name: 'メニュー' });
  await expect(menuButton).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(750);
  await menuButton.click();
  const reopenedMenu = page.getByRole('dialog', { name: 'メニュー' });
  await expect(reopenedMenu).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'せってい', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'せってい' })
    .getByRole('button', { name: /ほごしゃ/ })
    .click();
  await page.getByLabel('あんしょうばんごう').fill('123456');
  await page.getByRole('button', { name: 'ひらく', exact: true }).click();
  await page.getByRole('button', { name: /^JSONを(?:表示|ひょうじ)$/ }).click();
  const reopenedJsonBox = page.getByLabel('セーブデータJSON');
  state.progress.lastInn = { map: 'missing-map', x: 0, y: 0 };
  await reopenedJsonBox.fill(JSON.stringify(state));
  await page.getByRole('button', { name: /^JSONを(?:読|よ)みこむ$/ }).click();
  await expect(importError).toBeVisible();

  state.progress.lastInn = null;
  const now = Date.now();
  state.learning.conceptStates['sansu.g1.addition.single-digit'] = {
    understanding: 0.6,
    retention: 0.5,
    confidence: 0.7,
    attempts: 4,
    independentSuccesses: 2,
    streak: 0,
    lastSeenAt: now,
    lastSuccessAt: now - 1000,
    lastFailureAt: now,
    dueAt: now - 1,
    intervalDays: 2,
  };
  state.learning.attempts.push({
    id: 'e2e-attempt',
    profileId: 'local',
    questionId: 'sansu.g1.tashizan.0002',
    presentedAt: now - 1000,
    answeredAt: now,
    firstAnswer: 'b',
    finalAnswer: 'b',
    score: 0,
    timeMs: 1000,
    attempts: 1,
    hintsUsed: 0,
    timedOut: false,
    reason: 'battle',
    appVersion: 'e2e',
  });
  state.learning.attempts.push({
    ...state.learning.attempts.at(-1)!,
    id: 'e2e-unlinked-attempt',
    questionId: 'sansu.g3.balance.notebooks-cost',
    presentedAt: now + 1000,
    answeredAt: now + 2000,
    firstAnswer: 'c',
    finalAnswer: 'c',
  });
  await reopenedJsonBox.fill(JSON.stringify(state));
  await page.getByRole('button', { name: /^JSONを(?:読|よ)みこむ$/ }).click();
  await expect(page.getByRole('heading', { name: /ほごしゃメニュー/ })).toHaveCount(0, {
    timeout: 30_000,
  });
  await page.waitForTimeout(700);
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 30_000,
  });
  await page.getByRole('button', { name: 'メニュー' }).click({ timeout: 30_000 });
  await expect(menu).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'せってい', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'せってい' })
    .getByRole('button', { name: /ほごしゃ/ })
    .click();
  await page.getByLabel('あんしょうばんごう').fill('123456');
  await page.getByRole('button', { name: 'ひらく', exact: true }).click();

  await expect(page.getByText(/^(?:一位数の加法|いちいすうの かほう)$/).first()).toBeVisible();
  await expect(page.getByText(/(?:理解|りかい) 60%/)).toBeVisible();
  await expect(page.getByText(/(?:復習の時期です|ふくしゅうのじきです)/)).toBeVisible();
  await expect(page.getByText(/(?:選んだ答え|えらんだこたえ)「b」/)).toBeVisible();
});
