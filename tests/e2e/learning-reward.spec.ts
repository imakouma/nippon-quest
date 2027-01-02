import { expect, test, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import type { HudStore } from '../../src/ui/battle/store';
import { seedFirstSaveSlot } from './newGame';

function notify(page: Page) {
  return page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('nq:learning-reward', { detail: { earned: 1, reasons: ['correction'] } }),
    );
  });
}

async function expectClear(page: Page, selectors: string) {
  const reward = page.locator('.nq-learning-reward');
  await expect(reward).toBeVisible();
  const overlaps = await reward.evaluate((notice, selectors) => {
    const box = notice.getBoundingClientRect();
    return Array.from(document.querySelectorAll(selectors))
      .filter((node) => {
        const r = node.getBoundingClientRect();
        return (
          r.width &&
          r.height &&
          box.left < r.right &&
          box.right > r.left &&
          box.top < r.bottom &&
          box.bottom > r.top
        );
      })
      .map((node) => node.className);
  }, selectors);
  expect(overlaps).toEqual([]);
}

test('戦闘のコンボを隠さず、技選択とダメージ表示の間は通知を保留する', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=8');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').click();
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  await expect(skill).toBeVisible();
  const hud = await page.evaluateHandle(
    () => (window.__nq.scene.getScene('Battle') as unknown as { hud: HudStore }).hud,
  );
  await hud.evaluate((store) => store.set({ combo: { count: 2, percent: 10 } }));
  await expect(page.locator('.nq-combo')).toBeVisible();
  await notify(page);
  const indicators = '.nq-combo, .orchard-plates .status, .nq-cmdwin, .nq-charge-dock, .nq-foe';
  await expectClear(page, indicators);
  const edgeDistance = await page.locator('.nq-learning-reward').evaluate((el) => {
    const stage = el.parentElement!.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return Math.min(box.top - stage.top, stage.bottom - box.bottom) / stage.height;
  });
  expect(edgeDistance).toBeCloseTo(18 / 540);
  await skill.click();
  await expect(page.locator('.nq-menu-skill')).toBeVisible();
  await expect(page.locator('.nq-learning-reward')).toHaveCount(0);
  await hud.evaluate((store) =>
    store.set({
      menu: 'commands',
      popups: [{ id: 1, x: 480, y: 85, kind: 'damage', text: '12' }],
    }),
  );
  await expect(page.locator('.nq-pop')).toBeAttached();
  await expect(page.locator('.nq-learning-reward')).toHaveCount(0);
  await hud.evaluate((store) => store.set({ popups: [] }));
  await expectClear(page, indicators);
  await hud.dispose();
});

test('りんごの町でメニュー中に届いた報酬は閉じた後に表示し、会話中は隠す', async ({ page }) => {
  test.setTimeout(90_000);
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.currentMap = 'aomori-town';
  game.progress.position = { x: 6 * 16, y: 19 * 16 };
  game.progress.fieldSnapshot.facing = 'up';
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    'visit:aomori-town': 1,
  });
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  const talk = page.getByRole('button', { name: 'はなす', exact: true });
  await expect(talk).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();
  await expect(page.locator('.nq-menu-home')).toBeVisible();
  await notify(page);
  expect(await page.locator('.nq-learning-reward').count()).toBe(0);
  await page.locator('.nq-menu-close').click();
  await expectClear(page, '.nq-fhud > *');
  await expect(page.locator('.apple-enter')).toHaveCount(0);
  await talk.click();
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await expect(page.locator('.nq-learning-reward')).toHaveCount(0);
});
