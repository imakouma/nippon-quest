import { expect, test } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

test.use({ hasTouch: true });

test('商人の会話から売買を選び直す', async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => {
    const game = window.__nq;
    const state = game.registry.get('game');
    game.registry.set('game', {
      ...state,
      inventory: { 'aomori-ringo': Number.MAX_SAFE_INTEGER, 'common-musubi-dama': 3 },
      party: { ...state.party, bagItems: ['aomori-ringo', 'common-musubi-dama'] },
    });
    const field = game.scene.getScene('Overworld') as Phaser.Scene & {
      busy: boolean;
      openShop(speaker: string): Promise<void>;
    };
    // NPCとの会話を通さず店を開く場合も、会話中と同じようにフィールド操作を止める。
    field.busy = true;
    void field.openShop('おみせ').finally(() => {
      field.busy = false;
    });
  });
  await expect(page.getByRole('menuitem', { name: /かう/ })).toBeVisible();
  await page.getByRole('menuitem', { name: /かう/ }).click();
  const buy = page.getByRole('dialog', { name: 'かう' });
  await expect(buy).toBeVisible();
  await expect(buy.locator('.nq-town-list')).not.toContainText('うる');
  await buy
    .locator('.nq-town-list button')
    .filter({ hasText: /りんご/ })
    .first()
    .tap();
  await expect(buy).toContainText('この どうぐは これいじょう もてないよ。');
  await expect(buy.locator('.nq-wmap-go')).toBeDisabled();
  await buy.getByRole('button', { name: /とじる/ }).click();
  await page.evaluate(() => {
    const registry = window.__nq.registry;
    const state = registry.get('game');
    registry.set('game', { ...state, inventory: { ...state.inventory, 'aomori-ringo': 1 } });
  });
  await page.getByRole('menuitem', { name: /うる/ }).click();
  const sell = page.getByRole('dialog', { name: 'うる' });
  await expect(sell).toBeVisible();
  await expect(sell.locator('.nq-town-list')).toContainText('りんご');
  const beforeClose = await page.evaluate(() => {
    const game = window.__nq.registry.get('game');
    return { gold: game.player.gold, inventory: game.inventory };
  });
  const close = sell.getByRole('button', { name: /とじる/ });
  // 売却画面を開いてすぐ「とじる」を選んでも、先頭の商品を売らない。
  await close.focus();
  await page.keyboard.press('z');
  await expect(sell).toBeHidden();
  await expect(page.getByRole('menuitem', { name: /うる/ })).toBeVisible();
  expect(
    await page.evaluate(() => {
      const game = window.__nq.registry.get('game');
      return { gold: game.player.gold, inventory: game.inventory };
    }),
  ).toEqual(beforeClose);
  await page.getByRole('menuitem', { name: /うる/ }).click();
  await expect(sell).toBeVisible();
  const rows = sell.locator('.nq-town-list button');
  const sellAction = sell.locator('.nq-wmap-go');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toBeFocused();
  await expect(rows.first().locator('.nq-amap-cur svg')).toBeVisible();
  await page.screenshot({ path: info.outputPath('town-shop.png') });
  await page.keyboard.press('ArrowDown');
  await expect(rows.last()).toBeFocused();
  await expect(rows.last().locator('.nq-amap-cur svg')).toBeVisible();
  await expect(rows.first().locator('.nq-amap-cur svg')).toHaveCount(0);
  await page.keyboard.press('ArrowUp');
  await expect(rows.first()).toBeFocused();
  for (const [key, remaining] of [
    ['z', 2],
    ['Enter', 1],
  ] as const) {
    // 画面の再描画より先に決定が届く入力順で、現在の行を確定する。
    await rows.first().evaluate((button, key) => {
      button.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
      );
      const focused = document.activeElement;
      const confirm = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      if (focused instanceof HTMLButtonElement && focused.dispatchEvent(confirm) && key === 'Enter')
        focused.click();
    }, key);
    await expect
      .poll(() => page.evaluate(() => window.__nq.registry.get('game').inventory))
      .toMatchObject({
        'aomori-ringo': 1,
        'common-musubi-dama': remaining,
      });
    expect(await page.evaluate(() => window.__nq.registry.get('game').party.bagItems)).toContain(
      'common-musubi-dama',
    );
    await expect(rows.last()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(rows.first()).toBeFocused();
  }
  const gold = sell.locator('.nq-town-gold');
  const initialGold = await gold.textContent();
  await rows.last().tap();
  await expect(rows).toHaveCount(2);
  await expect(rows.last()).toHaveAttribute('aria-current', 'true');
  await expect(gold).toHaveText(initialGold ?? '');
  await page.keyboard.press('ArrowUp');
  await expect(rows.first()).toHaveAttribute('aria-current', 'true');
  const penTap = () =>
    rows.last().evaluate((button: HTMLButtonElement) => {
      button.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'pen' }));
      button.click();
    });
  await penTap();
  await expect(rows).toHaveCount(2);
  await expect(rows.last()).toHaveAttribute('aria-current', 'true');
  await expect(gold).toHaveText(initialGold ?? '');
  await penTap();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute('aria-current', 'true');
  await expect(rows.first()).toBeFocused();
  await expect(sellAction).toBeEnabled();
  await sellAction.click();
  await expect(rows).toHaveCount(0);
  expect(await page.evaluate(() => window.__nq.registry.get('game').party.bagItems)).toEqual([]);
  await expect(sell.getByRole('button', { name: /とじる/ })).toBeFocused();
  await sell.getByRole('button', { name: /とじる/ }).click();
  await expect(page.getByRole('menuitem', { name: /やめる/ })).toBeVisible();
});
