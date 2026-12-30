import { expect, test } from '@playwright/test';
import type { HudStore, StatusEffectView } from '../../src/ui/battle/store';

test('3D戦闘の状態変化、HPと名前、オトモの技、勝利画面が枠内に収まる', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(
    '/?debug=battle&battleView=3d&party=aomori&enemy=aomori-boss-tsugaru-no-nushi&grade=6&lv=45&ground=mountain',
  );
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').click();
  await expect(page.locator('.orchard-plates .status')).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const hud = await page.evaluateHandle(
    () => (window.__nq.scene.getScene('Battle') as unknown as { hud: HudStore }).hud,
  );
  await hud.evaluate((store) => {
    const effects: StatusEffectView[] = [
      { kind: 'attack', direction: 'down', turns: 2 },
      { kind: 'defense', direction: 'up', turns: 2 },
      { kind: 'stopped', direction: 'neutral', turns: 1 },
    ];
    store.set((s) => ({
      combo: { count: 10, percent: 50 },
      enemy: { ...s.enemy!, effects },
      allies: s.allies.map((a) => ({ ...a, effects })),
    }));
  });
  await expect(page.locator('.nq-party .nq-effects')).toHaveCount(2);
  const top = page.locator('.nq-party, .nq-foe, .nq-combo, .orchard-toggle:visible, .orchard-plates .status');
  expect(
    await top.evaluateAll((elements) => {
      const boxes = elements.map((el) => el.getBoundingClientRect());
      return boxes.every((a, i) =>
        boxes
          .slice(i + 1)
          .every((b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top),
      );
    }),
  ).toBe(true);
  const labels = page.locator('.orchard-plates strong, .nq-ally-name, .nq-foe-name');
  expect(
    await labels.evaluateAll((els) =>
      els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
    ),
  ).toEqual([]);

  await page.locator('[data-cmd="skill"]').click();
  const skills = page.locator('#nq-battle-skills');
  await expect(skills.locator('[data-skill]')).toHaveCount(5);
  expect(await skills.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await hud.evaluate((store) =>
    store.set({
      menu: 'none',
      result: {
        kind: 'victory',
        xp: 160,
        gold: 100,
        levelFrom: 44,
        level: 45,
        leveledUp: true,
        levelXp: 12,
        levelXpNeeded: 90,
        xpFrom: 0,
        xpTo: 0.13,
        needNext: 78,
        goldLost: 0,
        bonus: 30,
        maxCombo: 10,
        drops: Array.from({ length: 6 }, (_, i) => ({ name: 'どうぐ' + i, count: 1 })),
      },
    }),
  );
  await expect(page.locator('.nq-result-btns button')).toBeVisible();
  await expect(page.locator('.nq-panel')).toBeHidden();
  expect(
    await page
      .locator('.nq-result-victory')
      .evaluate(
        (el) =>
          el instanceof HTMLElement &&
          el.offsetHeight < el.parentElement!.clientHeight &&
          el.scrollHeight <= el.clientHeight + 1,
      ),
  ).toBe(true);
});
