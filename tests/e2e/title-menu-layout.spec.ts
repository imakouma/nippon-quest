import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('タイトルからセーブ枠まで同じ3Dの夜明けを表示する', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('#game-root canvas');
  await expect(scene).toHaveAttribute('data-title3d', 'ready', { timeout: 30_000 });
  const background = await page.locator('.nq-title-dawn').elementHandle();
  const hasScene = () =>
    background!.evaluate(
      (node) =>
        node.isConnected &&
        node instanceof HTMLCanvasElement &&
        !!node.getContext('webgl2') &&
        !window.__nq.textures.exists('title.bg'),
    );
  expect(await hasScene()).toBe(true);
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await expect(page.getByRole('button', { name: /スロット 1/ })).toBeVisible();
  expect(await hasScene()).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible();
  await expect(scene).toHaveAttribute('data-title3d', 'ready');
});

test('セーブ枠と旅の準備は開いた直後のEscでタイトルに戻る', async ({ page }) => {
  await page.goto('/');
  const start = page.getByRole('menuitem', { name: /はじめから/ });
  await expect(start).toBeEnabled({ timeout: 30_000 });
  // 重い3D描画の直後でも、次のフレームまでに届く入力を取りこぼさない。
  const openAndCancel = (button: HTMLElement) => {
    button.click();
    return !window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
  };
  expect(await start.evaluate(openAndCancel)).toBe(true);
  await expect(start).toBeVisible();
  await start.click();
  const slot = page.getByRole('button', { name: /スロット 1/ });
  expect(await slot.evaluate(openAndCancel)).toBe(true);
  await expect(start).toBeVisible();
});

test('縦長のPCでは横向き案内が出ず、夜明けの景色が上下まで広がる', async ({ page }) => {
  await page.setViewportSize({ width: 775, height: 899 });
  await page.goto('/');
  const start = page.getByRole('menuitem', { name: 'はじめから' });
  await expect(start).toBeEnabled({ timeout: 30_000 });
  const notice = page.locator('#nq-orientation-notice');
  for (const width of [775, 390]) {
    await page.setViewportSize({ width, height: 899 });
    await expect(notice).toBeHidden();
    await expect
      .poll(async () => {
        const box = (await page.locator('.nq-title-dawn').boundingBox())!;
        return Math.max(Math.abs(box.y), Math.abs(box.width - width), Math.abs(box.height - 899));
      })
      .toBeLessThan(1);
  }
  await start.click();
  await page.getByRole('button', { name: 'もどる' }).click();
  await expect(start).toBeFocused();
});

test('タイトルの2項目メニューは内容に合う幅で上下の余白がそろう', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/?resetSaves=1');

  const menu = page.locator('.nq-title-menu');
  const options = menu.locator('.nq-title-opt');
  await expect(menu).toBeVisible();
  await expect(options).toHaveCount(2);
  await expect
    .poll(() =>
      menu.evaluate((node) => node.getAnimations().every((animation) => animation.playState === 'finished')),
    )
    .toBe(true);

  const menuBox = await menu.boundingBox();
  const firstOptionBox = await options.first().boundingBox();
  const lastOptionBox = await options.last().boundingBox();
  expect(menuBox).not.toBeNull();
  expect(firstOptionBox).not.toBeNull();
  expect(lastOptionBox).not.toBeNull();

  expect(menuBox!.width).toBeLessThanOrEqual(190);
  const topGap = firstOptionBox!.y - menuBox!.y;
  const bottomGap = menuBox!.y + menuBox!.height - (lastOptionBox!.y + lastOptionBox!.height);
  expect(Math.abs(topGap - bottomGap)).toBeLessThanOrEqual(2);
});

test('タイトルの中央に独立した丸いボタンを並べ、選択の強調はキー操作に追従する', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/');
  await seedFirstSaveSlot(page, createNewGame({ name: 'ハル', grade: 1 }));

  const menu = page.locator('.nq-title-menu');
  const start = menu.getByRole('menuitem', { name: 'はじめから' });
  const resume = menu.getByRole('menuitem', { name: 'つづきから' });
  await expect(resume).toBeEnabled({ timeout: 30_000 });
  await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(menu).toHaveCSS('border-width', '0px');
  await expect(menu.locator('.nq-heart')).toHaveCount(0);
  await expect(menu.locator('svg, img')).toHaveCount(0);
  for (const button of [start, resume]) {
    const box = (await button.boundingBox())!;
    const label = (await button.locator(':scope > span').boundingBox())!;
    expect(Math.abs(label.x + label.width / 2 - box.x - box.width / 2)).toBeLessThan(1);
    expect(box.x + box.width / 2).toBeCloseTo(480, 0);
    expect(box.height).toBeGreaterThanOrEqual(48);
    expect((box.width - label.width) / 2).toBeLessThanOrEqual(30);
    expect(await button.evaluate((el) => parseFloat(getComputedStyle(el).borderRadius))).toBeGreaterThan(0);
  }
  await expect(start).toBeFocused();
  const selected = await start.evaluate((el) => getComputedStyle(el).color);
  await expect(resume).not.toHaveCSS('color', selected);
  await page.keyboard.press('ArrowDown');
  await expect(resume).toBeFocused();
  await expect(resume).toHaveCSS('color', selected);
  await expect(start).not.toHaveCSS('color', selected);
});
