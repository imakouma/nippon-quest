import { expect, test } from '@playwright/test';
import type { GameState } from '../../src/core/state/schema';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import { completeNewGameSetup } from './newGame';

for (const tab of ['マナビモノ', 'おたから']) {
  test(`${tab}図鑑${tab === 'マナビモノ' ? 'は右に記録を表示し、閉じると6列に戻る' : 'は県別の効果と個別の記録を表示する'}`, async ({
    page,
  }, info) => {
    // 全国一覧の大きなDOMを操作ごとに記録するCIだけ、図鑑の一連の操作に時間を確保する。
    const traceDex = tab === 'マナビモノ' && process.env.CI && process.env.E2E_PRODUCTION_BUILD === '1';
    test.setTimeout(traceDex ? 240_000 : 120_000);
    await page.goto('/?resetSaves=1');
    await page.getByRole('menuitem', { name: /はじめから/ }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await completeNewGameSetup(page, '図鑑確認');
    const game = await page.evaluate(() => window.__nq.registry.get('game') as GameState);
    game.dex.items.push('aomori-ringo');
    await page.evaluate(
      (stateJson) => {
        window.__nq.registry.set('game', JSON.parse(stateJson));
      },
      JSON.stringify(chooseStoryCompanion(game, 'iwate-kagurabi')),
    );
    await page.getByRole('button', { name: 'メニュー', exact: true }).click();
    await page
      .getByRole('button', { name: tab === 'マナビモノ' ? 'ずかん' : 'おたから', exact: true })
      .click();
    if (tab === 'おたから') {
      const viewport = page.getByRole('region', { name: 'おたからの ページ' });
      await expect(viewport.getByRole('button', { name: /つぎの けん|まえの けん/ })).toHaveCount(0);
      await expect(page.locator('.nq-dex-region-select')).toHaveCount(0);
      const treasure = viewport.locator('.nq-treasure-page .nq-treasure-dex');
      await expect(treasure.locator('.nq-treasure-heading')).toContainText('25％');
      await expect(treasure.locator('.nq-treasure-crest img')).toHaveJSProperty('complete', true);
      await expect(treasure).toContainText('1.25');
      await expect(treasure.locator('progress')).toHaveCount(0);
      await expect(treasure.getByRole('button')).toHaveCount(4);
      await treasure.getByRole('button', { name: /りんご/ }).click();
      await expect(treasure.locator('.nq-treasure-detail')).toContainText('りんご');
      await treasure
        .getByRole('button', { name: /みはっけん/ })
        .first()
        .click();
      await expect(treasure.locator('.nq-treasure-detail')).toContainText('まだ みつけていない');
      const track = viewport.locator('.nq-treasure-track');
      const settle = () => track.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const nextArt = viewport.locator('[data-position="1"] .nq-treasure-crest img');
      if (await nextArt.count()) await expect(nextArt).toHaveJSProperty('complete', true);
      const drag = async (direction: -1 | 1) => {
        await settle();
        const crest = treasure.locator('.nq-treasure-crest');
        const bounds = (await crest.boundingBox())!;
        const x = bounds.x + bounds.width / 2;
        const y = bounds.y + bounds.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 150 * direction, y, { steps: 8 });
        const active = (await viewport.locator('[data-position="0"]').boundingBox())!;
        const adjacent = (await viewport.locator(`[data-position="${-direction}"]`).boundingBox())!;
        const [left, right] = direction === -1 ? [active, adjacent] : [adjacent, active];
        expect(Math.abs(left.x + left.width - right.x)).toBeLessThan(1);
        expect(Math.abs(active.x - bounds.x)).toBeGreaterThan(35);
        await page.mouse.up();
      };
      await drag(-1);
      await expect(treasure.locator('.nq-treasure-heading')).toContainText('ぬくもり');
      await expect(page.locator('.nq-treasure-page')).toHaveAttribute('data-direction', '1');
      await expect(treasure).toContainText('0％');
      await drag(1);
      await expect(page.locator('.nq-treasure-page')).toHaveAttribute('data-direction', '-1');
      await settle();
      const panel = (await treasure.locator('.nq-treasure-set').boundingBox())!;
      const y = panel.y + panel.height / 2;
      await page.mouse.click(panel.x + panel.width * 0.75, y);
      await expect(treasure.locator('.nq-treasure-heading')).toContainText('ぬくもり');
      await page.mouse.click(panel.x + panel.width * 0.25, y);
      await expect(treasure.locator('.nq-treasure-heading')).toContainText('みのり');
      await expect(treasure.locator('.nq-treasure-effect')).toContainText('1.25');
      const clipped = await treasure
        .locator('.nq-treasure-effect')
        .evaluate((el) => el.scrollHeight > el.clientHeight);
      expect(clipped).toBe(false);
      for (const [viewportSize, secondaryEnd] of [
        [{ width: 844, height: 390 }, 'pointerup'],
        [{ width: 851, height: 393 }, 'pointercancel'],
      ] as const) {
        await page.setViewportSize(viewportSize);
        const swipe = (cancelPrimary: boolean) =>
          viewport.evaluate(
            (target, options) => {
              const pointer = (type: string, pointerId: number, clientX: number) =>
                target.dispatchEvent(
                  new PointerEvent(type, {
                    bubbles: true,
                    pointerType: 'touch',
                    pointerId,
                    isPrimary: pointerId === 1,
                    clientX,
                  }),
                );
              pointer('pointerdown', 1, 150);
              pointer('pointerdown', 2, 160);
              pointer(options.secondaryEnd, 2, 160);
              if (options.cancelPrimary) pointer('pointercancel', 1, 150);
              pointer('pointerup', 1, 60);
            },
            { cancelPrimary, secondaryEnd },
          );
        await swipe(true);
        await expect(treasure.locator('.nq-treasure-heading')).toContainText('みのり');
        await swipe(false);
        await expect(treasure.locator('.nq-treasure-heading')).toContainText('ぬくもり');
        await viewport.press('PageUp');
        await expect(treasure.locator('.nq-treasure-heading')).toContainText('みのり');
      }
      await page.screenshot({ path: info.outputPath('treasure-dex.png') });
      return;
    }

    const firstKnown = page.locator('.nq-dex-numbered [data-menu-entry]:not(.nq-menu-unknown)').first();
    await expect(firstKnown).toHaveAttribute('aria-current', 'true');
    await expect(firstKnown).toBeFocused();
    await expect(firstKnown).toBeInViewport();
    const regions = page.locator('.nq-dex-region summary');
    const regionOptions = page.locator('.nq-dex-region-options');
    const picker = page.locator('details.nq-dex-region');
    await regions.focus();
    await page.keyboard.press('Enter');
    await expect(picker).toHaveAttribute('open', '');
    await page.keyboard.press('Tab');
    await expect(regionOptions.getByRole('button').first()).toBeFocused();
    await expect(picker).toHaveAttribute('open', '');
    await regionOptions.getByRole('button').last().focus();
    await page.keyboard.press('Tab');
    await expect(picker).not.toHaveAttribute('open', '');
    await expect(page.locator('.nq-menu-back')).toBeFocused();
    await regions.click();
    await regionOptions.getByRole('button').first().focus();
    await page.keyboard.press('Escape');
    await expect(picker).not.toHaveAttribute('open', '');
    await expect(regions).toBeFocused();
    await regions.click();
    await regionOptions.getByRole('button', { name: /東北|とうほく/ }).click();
    await expect(regions).toBeFocused();
    await expect(firstKnown).toHaveAttribute('aria-current', 'true');
    await expect(firstKnown).toBeInViewport();
    const grid = page.locator('.nq-dex-numbered');
    const cards = grid.locator('[data-menu-entry]');
    const owned = grid.getByRole('button', { name: tab === 'マナビモノ' ? /なかま/ : /りんご/ });
    await expect(owned).toHaveCount(1);
    await expect(owned).not.toHaveClass(/nq-menu-unknown/);
    await expect(owned.locator('.nq-dex-card-number')).toHaveText(/^No\.\d{3}$/);
    await expect(grid.locator('.nq-menu-unknown').first().locator('.nq-opt-name')).toHaveText('？？？');
    await expect(grid.locator('.nq-party-tag')).toHaveCount(0);
    const detail = page.locator('.nq-dex-info');
    await expect(detail).toHaveCount(0);
    await owned.focus();
    await page.keyboard.down('z');
    await expect(detail).toBeVisible();
    await page.keyboard.down('z');
    await expect(detail).toBeVisible();
    await page.keyboard.up('z');
    await expect(detail.locator('.nq-dex-travel-name')).not.toHaveText('？？？');
    const size = detail.locator('.nq-dex-travel-size');
    await expect(size.locator('dd')).toHaveText('');
    await expect(size.getByLabel('1マス つかう')).toBeVisible();
    await expect(size.locator('.nq-dex-bag-cells i')).toHaveCount(1);
    const panelBox = await detail.boundingBox();
    const gridBox = await grid.boundingBox();
    expect(panelBox!.x).toBeGreaterThanOrEqual(gridBox!.x + gridBox!.width);
    const memo = detail.locator('.nq-dex-travel-memo');
    await expect(detail.locator('.nq-dex-travel-art img')).toHaveCount(0);
    const model = detail.locator('.nq-dex-travel-art canvas[data-model-id]');
    await expect(model).toBeVisible();
    await expect
      .poll(() => model.evaluate((node: HTMLCanvasElement) => !!node.getContext('webgl2')))
      .toBe(true);
    await expect(model).toHaveAttribute('data-yaw', '-0.280');
    const rect = (await model.boundingBox())!;
    await page.mouse.move(rect.x + rect.width * 0.3, rect.y + rect.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * 0.7, rect.y + rect.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(model).not.toHaveAttribute('data-yaw', '-0.280');
    await expect(model).toBeVisible();
    const forms = detail.locator('.nq-dex-travel-family button');
    await expect(forms).toHaveCount(3);
    const knownNumber = Number(
      (await detail.locator('.nq-dex-record-head span').first().textContent())?.slice(3),
    );
    await forms.nth(1).click();
    await expect(detail.locator('.nq-dex-record-head')).toContainText(
      `No.${String(knownNumber + 1).padStart(3, '0')}`,
    );
    await expect(detail.locator('.nq-dex-travel-art')).toHaveClass(/nq-menu-unknown-art/);
    await expect(memo.locator('p')).toHaveText('？');
    await expect(detail.locator('.nq-dex-travel-art :is(img, canvas, [data-model-thumb])')).toHaveCount(0);
    await forms.first().click();
    const memoBox = await memo.boundingBox();
    expect(memoBox!.y + memoBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height);
    await page.screenshot({ path: info.outputPath(`dex-${tab}-record.png`) });
    await owned.click();
    await expect(detail).toHaveCount(0);
    await owned.click();
    await page.locator('.nq-menu-title').click();
    await expect(detail).toHaveCount(0);
    const ownedNumber = await owned.locator('.nq-dex-card-number').textContent();

    for (const width of [960, 640]) {
      await page.setViewportSize({ width, height: (width * 9) / 16 });
      await cards.first().click();
      await cards.first().click();
      await expect(cards.first()).toBeFocused();
      const boxes = await Promise.all(Array.from({ length: 7 }, (_, i) => cards.nth(i).boundingBox()));
      for (const box of boxes.slice(0, 6)) expect(box!.y).toBeCloseTo(boxes[0]!.y, 0);
      expect(boxes[5]!.x).toBeGreaterThan(boxes[4]!.x);
      expect(boxes[6]!.x).toBeCloseTo(boxes[0]!.x, 0);
      expect(boxes[6]!.y).toBeGreaterThan(boxes[0]!.y);
      await page.keyboard.press('ArrowDown');
      await expect(cards.nth(6)).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(cards.first()).toBeFocused();
      await expect(grid.locator('.nq-focus')).toHaveCount(1);
      expect(await cards.first().evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      const number = cards.first().locator('.nq-dex-card-number');
      expect(await number.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath(`dex-${tab}-${width}.png`) });
    }
    await regions.click();
    await regionOptions.getByRole('button', { name: /北海道|ほっかいどう/ }).click();
    await regions.click();
    await regionOptions.getByRole('button', { name: /東北|とうほく/ }).click();
    await expect(owned.locator('.nq-dex-card-number')).toHaveText(ownedNumber!);
    const numbers = await cards.locator('.nq-dex-card-number').allTextContents();
    expect(new Set(numbers).size).toBe(numbers.length);
    await cards.first().focus();
    await page.keyboard.press('Tab');
    const second = cards.nth(1);
    await expect(second).toBeFocused();
    await expect(second).toHaveAttribute('aria-current', 'true');
    await page.keyboard.press('z');
    await expect(second).toHaveAttribute('aria-expanded', 'true');
    await expect(detail).toBeVisible();

    const back = page.locator('button.nq-menu-back');
    await back.focus();
    await page.keyboard.press('z');
    await expect(page.locator('.nq-menu-home')).toBeVisible();
    await expect(detail).toHaveCount(0);
  });
}
