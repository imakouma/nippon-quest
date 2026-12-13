import { expect, test } from '@playwright/test';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

const prefectures = [
  { area: 'yamagata', name: '山形', count: 60, at: [40, 61], signs: ['akita'] },
  { area: 'fukushima', name: '福島', count: 70, at: [53, 16], signs: ['akita', 'yamagata'] },
] as const;

for (const { area, name, count, at, signs } of prefectures) {
  test(`${name}フィールドに実在名所${count}点が表示される`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const viewport = page.viewportSize();
    if (testInfo.project.use.isMobile && viewport) {
      await page.setViewportSize({ width: viewport.height, height: viewport.width });
    }
    await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
      times: 1,
    });
    await page.goto('/');
    const state = createNewGame({ name: 'ハル', grade: 1 });
    state.progress.currentArea = area;
    state.progress.currentMap = `${area}-field`;
    state.progress.position = { x: at[0] * 16, y: at[1] * 16 };
    state.progress.counters['story.prologue'] = 1;
    state.progress.areaSigns.push('aomori', 'iwate', 'miyagi', ...signs);
    state.progress.counters[interPrefectureArrivalKey(area)] = 1;
    state.progress.counters[`visit:${area}-field`] = 1;
    await seedFirstSaveSlot(page, state);
    const continueGame = page.getByRole('menuitem', { name: /つづきから/ });
    const slot = page.getByRole('button', { name: /スロット 1/ });
    if (testInfo.project.use.hasTouch) {
      await continueGame.tap({ timeout: 60_000 });
      await slot.tap();
    } else {
      await continueGame.click({ timeout: 60_000 });
      await slot.click();
    }
    const canvas = page.locator('#game-root canvas');
    await expect(canvas).toHaveAttribute('data-player-tile', at.join(','), { timeout: 45_000 });
    await expect(canvas).toHaveAttribute('data-input-ready', 'true');
    const landmarks = await page.evaluate((atlasKey) => {
      const scene = window.__nq.scene.getScene('Overworld');
      return scene.children
        .getAll()
        .filter(
          (object): object is Phaser.GameObjects.Image =>
            'texture' in object && (object as Phaser.GameObjects.Image).texture.key === atlasKey,
        )
        .map(({ frame, x, y, visible }) => ({ name: frame.name, x, y, visible }));
    }, `field.landmarks.${area}`);
    expect(landmarks).toHaveLength(count);
    expect(new Set(landmarks.map(({ name }) => name)).size).toBe(count);
    expect(landmarks.every(({ visible }) => visible)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${area}-field.png`) });

    if (testInfo.project.use.hasTouch) {
      await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
      await expect(page.getByRole('dialog', { name: 'メニュー', exact: true })).toBeVisible();
    }
  });
}
