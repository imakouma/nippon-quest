import { expect, test } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test('手帳の目標と達成済みをスマホ横画面で切り替えられる', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/');
  const start = page.locator('.nq-title-opt').first();
  await expect(start).toBeEnabled({ timeout: 60_000 });
  await start.tap();
  await page.locator('.nq-save-slots > div > button').first().tap();
  await completeNewGameSetup(page);
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      registry: {
        get(key: string): { progress: { missions: Record<string, { status: string; progress: number }> } };
      };
    };
    scene.registry.get('game').progress.missions['aomori-ms-01'] = { status: 'accepted', progress: 0 };
  });
  const objectiveBox = await page.locator('.nq-quest-objective').boundingBox();
  const miniMapBox = await page.locator('.nq-mini').boundingBox();
  expect(objectiveBox).not.toBeNull();
  expect(miniMapBox).not.toBeNull();
  expect(Math.abs(objectiveBox!.width - miniMapBox!.width)).toBeLessThan(1);
  await expect(page.locator('.nq-objective-text')).toHaveCSS('font-size', '15px');
  await expect(page.locator('.nq-objective-text')).toHaveCSS('word-break', 'keep-all');
  const wordLines = await page.locator('.nq-objective-text').evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const start = node.textContent?.indexOf('ぬしへ') ?? -1;
      if (start < 0) continue;
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + 'ぬしへ'.length);
      return range.getClientRects().length;
    }
    return 0;
  });
  expect(wordLines).toBe(1);
  await page.getByRole('button', { name: /てちょうを ひらく/ }).tap();
  const dialog = page.getByRole('dialog', { name: '青森県の ちず' });
  const nationalMap = dialog.locator('.nq-amap-world');
  await expect(nationalMap).toHaveCount(0);
  const goalMap = await dialog.locator('.nq-amap-view').boundingBox();
  await dialog.getByRole('button', { name: 'ばしょ', exact: true }).tap();
  const placeMap = await dialog.locator('.nq-amap-view').boundingBox();
  const placeList = await dialog.locator('.nq-wmap-right').boundingBox();
  expect(goalMap).not.toBeNull();
  expect(placeMap).not.toBeNull();
  const nationalMapBox = await nationalMap.boundingBox();
  expect(nationalMapBox).not.toBeNull();
  expect(nationalMapBox!.y).toBeGreaterThanOrEqual(placeMap!.y + placeMap!.height);
  expect(Math.abs(nationalMapBox!.x + nationalMapBox!.width - placeMap!.x - placeMap!.width)).toBeLessThan(2);
  expect(placeList).not.toBeNull();
  expect(placeMap!.x).toBeGreaterThan(placeList!.x);
  expect(Math.abs(goalMap!.x - placeMap!.x)).toBeLessThan(10);
  expect(Math.abs(goalMap!.y - placeMap!.y)).toBeLessThan(10);
  await dialog.getByRole('button', { name: 'てちょう', exact: true }).tap();
  await expect(dialog.getByRole('button', { name: 'てちょう', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const goal = dialog.locator('.nq-journal-goal').first();
  await expect(goal).toBeVisible();
  await goal.tap();
  await expect(goal).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('.nq-journal-map-dot.is-selected')).toBeVisible();
  const track = dialog.locator('.nq-journal-track');
  await track.tap();
  await expect(track).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('.nq-journal-filter select').selectOption('done');
  await expect(dialog.locator('.nq-journal-goal')).toHaveCount(0);
  await dialog.locator('.nq-journal-filter select').selectOption('active');
  await expect(goal).toBeVisible();
  const map = dialog.locator('.nq-amap-view');
  const dot = dialog.locator('.nq-journal-map-dot').first();
  const [mapBox, dotBox] = await Promise.all([map.boundingBox(), dot.boundingBox()]);
  expect(mapBox).not.toBeNull();
  expect(dotBox).not.toBeNull();
  await page.touchscreen.tap(dotBox!.x + dotBox!.width / 2, dotBox!.y + dotBox!.height / 2);
  await expect(goal).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: testInfo.outputPath('journal-landscape.png') });
  const mission = dialog.locator('.nq-journal-goal').filter({ hasText: 'リンゴロン' });
  await mission.tap();
  await track.tap();
  await dialog.getByRole('button', { name: /とじる/ }).tap();
  await expect(page.locator('.nq-quest-objective')).toContainText('リンゴロン');
  await expect(page.locator('.nq-quest-direction')).toHaveCount(0);
  await page.locator('.nq-quest-objective').tap();
  await expect(dialog.locator('.nq-journal-goal').filter({ hasText: 'リンゴロン' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(dialog.locator('.nq-journal-track')).toHaveAttribute('aria-pressed', 'true');
});
