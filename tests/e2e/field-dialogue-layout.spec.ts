import { expect, test, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import type { DialogueLine } from '../../src/ui/dialogue';
import { seedFirstSaveSlot } from './newGame';

test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });

async function town(page: Page) {
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.currentMap = 'aomori-town';
  game.progress.position = { x: 13 * 16, y: 19 * 16 };
  game.progress.fieldSnapshot.facing = 'up';
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    'visit:aomori-town': 1,
  });
  game.settings.touchLayout = { x: 100, y: 100, size: 150, opacity: 90 };
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).click({ timeout: 60_000 });
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 50_000,
  });
  await expect(page.locator('.nq-context-action')).toBeVisible();
}

async function collisions(page: Page, selectors: string[]) {
  return page.evaluate((selectors) => {
    const issues: string[] = [];
    const stage = document.querySelector('#ui-layer')!.getBoundingClientRect();
    const boxes = selectors.map((selector) => {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) throw new Error(selector);
      if (
        rect.left < stage.left - 1 ||
        rect.right > stage.right + 1 ||
        rect.top < stage.top - 1 ||
        rect.bottom > stage.bottom + 1
      )
        issues.push(selector + ' outside');
      return rect;
    });
    boxes.forEach((a, i) =>
      boxes.forEach((b, j) => {
        if (
          i < j &&
          a.left < b.right - 1 &&
          a.right > b.left + 1 &&
          a.top < b.bottom - 1 &&
          a.bottom > b.top + 1
        )
          issues.push(selectors[i] + ' / ' + selectors[j]);
      }),
    );
    return issues;
  }, selectors);
}

test('右下に置いた最大サイズの移動パッドでも店主に話しかけられる', async ({ page }, info) => {
  test.setTimeout(150_000);
  await town(page);
  const hud = [
    '.nq-fhud-map',
    '.nq-fhud-right',
    '.nq-virtual-stick',
    '.nq-context-action',
    '.nq-quest-direction',
  ];
  await expect(page.locator('.nq-quest-direction')).toBeVisible();
  expect(await collisions(page, hud)).toEqual([]);
  await expect(page.locator('.nq-atitle')).toBeHidden({ timeout: 10_000 });
  await page.screenshot({ path: info.outputPath('field-actions.png') });
  for (const selector of ['.nq-mini', '.nq-context-action']) {
    await expect(page.locator(selector)).not.toHaveCSS('border-radius', '0px');
  }
  await expect(page.locator('.nq-context-action svg[aria-hidden="true"]')).toBeVisible();
  await page.locator('.nq-context-action').tap();
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await expect(page.locator('.nq-virtual-stick')).toBeHidden();
  await expect(page.locator('.nq-dlg-text[aria-live="polite"]')).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: info.outputPath('shop-dialogue.png') });
});

test('3行の会話でも舞台・話者・本文・選択肢がそれぞれ見え、選択できる', async ({ page }, info) => {
  test.setTimeout(150_000);
  await town(page);
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      choose(lines: DialogueLine[], choices: string[]): Promise<number>;
    };
    void scene.choose(
      [
        {
          speaker: '園の人',
          shot: 'aomori/9',
          text: '水は そこまで 来てるのに、\nこっちの なえまで 来ないんだ。\nどこで とまっているか、見てくれる？',
        },
      ],
      ['はい', 'いいえ'],
    );
  });
  await expect(page.locator('.nq-dlg-choices')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.nq-dlg-stage')).toBeVisible();
  await expect(page.locator('.apple-enter')).toBeHidden();
  await page.screenshot({ path: info.outputPath('dialogue-choices.png') });
  for (const panel of ['.nq-dlg-box', '.nq-dlg-name', '.nq-dlg-choices']) {
    await expect(page.locator(panel)).not.toHaveCSS('border-radius', '0px');
  }
  const selected = page.locator('[role="menuitem"][aria-current="true"]');
  await expect(selected).not.toHaveCSS('background-image', 'none');
  await page.keyboard.press('ArrowDown');
  await expect(selected).toContainText('いいえ');
  expect(await collisions(page, ['.nq-dlg-name', '.nq-dlg-box', '.nq-dlg-choices', '.nq-dlg-stage'])).toEqual(
    [],
  );
  await page.getByRole('menuitem', { name: 'いいえ' }).tap();
  await expect(page.locator('.nq-dlg')).toHaveCount(0);
  await expect(page.locator('.apple-enter')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'はなす', exact: true })).toBeVisible();
});
