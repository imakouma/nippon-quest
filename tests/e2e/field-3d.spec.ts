import { expect, test, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { seedFirstSaveSlot } from './newGame';
import { walkOneTile } from './fieldMovement';

async function resume(page: Page) {
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.prologue'] = 1;
  game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  game.progress.position = { x: 70 * 16, y: 64 * 16 };
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).click({ timeout: 60_000 });
  await page.getByRole('button', { name: /スロット 1/ }).click();
}

test('3Dの描画を待ち、旧タイルや歩行シートを読み込まずに歩ける', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  const retired: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/\/town-npcs\/|\/aomori-(orchard-|woodland-|sakura-)|\/ocean-wave[.-]/.test(request.url()))
      retired.push(request.url());
  });
  await resume(page);
  const canvas = page.locator('#aomori-field-3d');
  const input = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-field-tile', '70,64', { timeout: 60_000 });
  await expect(canvas).toBeVisible();
  await expect(input).toHaveCSS('opacity', '0');
  const coverage = () =>
    canvas.evaluate((view: HTMLCanvasElement) => {
      const input = document.querySelector('#game-root canvas')!.getBoundingClientRect();
      const area = view.getBoundingClientRect();
      return Math.max(
        ...(['width', 'height', 'left', 'top'] as const).map((key) => Math.abs(input[key] - area[key])),
      );
    });
  await expect.poll(coverage).toBeLessThan(1);
  const before = await canvas.screenshot();
  await walkOneTile(page, 'ArrowRight', [71, 64]);
  await expect(canvas).toHaveAttribute('data-field-tile', '71,64');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(coverage).toBeLessThan(1);
  await page.setViewportSize({ width: 960, height: 540 });
  await expect.poll(coverage).toBeLessThan(1);
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
  await page.setViewportSize({ width: 682, height: 899 });
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await expect.poll(() => canvas.boundingBox()).toEqual({ x: 0, y: 0, width: 682, height: 899 });
  await walkOneTile(page, 'ArrowLeft', [70, 64]);
  await expect(canvas).toHaveAttribute('data-field-tile', '70,64');
  expect(retired).toEqual([]);
  expect(errors).toEqual([]);
  await canvas.evaluate((node) => node.dispatchEvent(new Event('webglcontextlost')));
  await expect(page.getByRole('alertdialog')).toContainText('WebGL 2');
  await expect(input).toHaveCSS('opacity', '0');
  await expect(page.getByRole('button', { name: 'よみなおす' })).toBeVisible();
});

const fieldModule = /\/(?:src\/scenes\/overworld\/aomori3d\.ts|assets\/aomori3d-[^/]+\.js)(?:\?.*)?$/;

test('つづきからの3D先読みが一度失敗しても保存地点から再開できる', async ({ page }) => {
  test.setTimeout(120_000);
  let interrupted = false;
  await page.route(
    fieldModule,
    (route) => {
      interrupted = true;
      return route.abort('connectionrefused');
    },
    { times: 1 },
  );
  await resume(page);
  await expect(page.locator('#aomori-field-3d')).toHaveAttribute('data-field-tile', '70,64', {
    timeout: 60_000,
  });
  expect(interrupted).toBe(true);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('3Dファイルを取得できないときは通信を案内し、再読込後に遊べる', async ({ page }) => {
  test.setTimeout(120_000);
  // 新規開始では初回セーブ後のフィールドで3Dモジュールを遅延取得する。
  await page.route(fieldModule, (route) => route.abort('connectionrefused'), { times: 1 });
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await page.getByRole('button', { name: 'はじめる' }).click();
  const error = page.getByRole('alertdialog');
  await expect(error).toBeVisible({ timeout: 60_000 });
  await expect(error).toContainText('つうしん');
  await expect(error).not.toContainText('WebGL');
  await error.getByRole('button', { name: 'よみなおす' }).click();
  await page.getByRole('menuitem', { name: /つづきから/ }).click({ timeout: 60_000 });
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.locator('#aomori-field-3d')).toBeVisible({ timeout: 60_000 });
  await expect(error).toHaveCount(0);
});

test('WebGL 2 がないときに旧フィールドを表示しない', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, kind: string, options?: unknown) {
        return kind === 'webgl2' ? null : Reflect.apply(get, this, [kind, options]);
      },
    });
  });
  await resume(page);
  await expect(page.getByRole('alertdialog')).toContainText('WebGL 2', { timeout: 60_000 });
  await expect(page.locator('#game-root canvas')).toHaveCSS('opacity', '0');
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'false');
  await expect(page.locator('#aomori-field-3d')).toHaveCount(0);
  await page.getByRole('button', { name: 'よみなおす' }).click();
  await expect(page.getByRole('menuitem', { name: /つづきから/ })).toBeVisible({ timeout: 60_000 });
});

test('縦長のPCでも仲間の名前入力で3Dプレビューの構図を保つ', async ({ page }, info) => {
  test.setTimeout(120_000);
  await resume(page);
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 60_000,
  });
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      plazaField(): { nickname(id: string, shot: string): Promise<string> };
    };
    void scene.plazaField().nickname('aomori-ringoron', 'aomori/25/iwate-izumiko/aomori-ringoron');
  });
  const stage = page.locator('.nq-name-stage[data-rendered="true"]');
  await expect(stage).toBeVisible({ timeout: 30_000 });
  const size = () => stage.evaluate((node) => [node.clientWidth, node.clientHeight]);
  const landscape = await size();
  await page.setViewportSize({ width: 390, height: 899 });
  await expect
    .poll(() => page.locator('.nq-story-name-staged').evaluate((node) => node.getBoundingClientRect().height))
    .toBeGreaterThan(898);
  await page.screenshot({ path: info.outputPath('nickname-portrait.png') });
  await expect.poll(size).toEqual(landscape);
  await page.getByRole('textbox', { name: 'なまえ' }).fill('りんご');
  await page.getByRole('button', { name: 'これで けってい' }).click();
  await expect(stage).toHaveCount(0);
});
