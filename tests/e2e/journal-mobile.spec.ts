import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test('手帳の目標と達成済みをスマホ横画面で切り替えられる', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  const legacy: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/assets/sprites/')) legacy.push(req.url());
  });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.position = { x: 69 * 16, y: 68 * 16 };
  game.progress.eventsDone.push(
    'tutorial.battle-basics',
    'story.aomori.nebuta-paper',
    'regionboss.aomori.nebuta',
    'regionboss.aomori.sannai',
    'regionboss.aomori.tsugaru',
  );
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.aomori.izumiko': 1,
    'story.town.aomori': 1,
    'visit:aomori-town': 1,
  });
  game.progress.missions['aomori-ms-01'] = { status: 'accepted', progress: 0 };
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).tap();
  await page.getByRole('button', { name: /スロット 1.*ハル/ }).tap();
  await expect(page.locator('.nq-quest-objective')).toBeVisible({ timeout: 45_000 });
  for (const selector of ['.nq-objective-face', '.nq-quest-face']) {
    await expect(page.locator(selector)).toBeVisible();
    expect(
      await page.locator(selector).evaluate(async (image: HTMLImageElement) => {
        await image.decode();
        return image.naturalWidth;
      }),
    ).toBe(256);
  }
  expect(legacy).toEqual([]);
  const objectiveBox = await page.locator('.nq-quest-objective').boundingBox();
  const miniMapBox = await page.locator('.nq-mini').boundingBox();
  expect(objectiveBox).not.toBeNull();
  expect(miniMapBox).not.toBeNull();
  expect(Math.abs(objectiveBox!.width - miniMapBox!.width)).toBeLessThan(1);
  await expect(page.locator('.nq-objective-text')).toHaveCSS('font-size', '15px');
  await expect(page.locator('.nq-objective-text')).toHaveCSS('word-break', 'keep-all');
  await page.evaluate(() => {
    const field = window.__nq.scene.getScene('Overworld') as unknown as {
      areaMapView(): { journalRegions?: { names: readonly string[] } | null } | null;
    };
    const original = field.areaMapView.bind(field);
    document.body.dataset.journalLabelScans = '0';
    field.areaMapView = () => {
      const map = original();
      const regions = map?.journalRegions;
      if (regions) {
        const names = regions.names;
        Object.defineProperty(regions, 'names', {
          get() {
            document.body.dataset.journalLabelScans = String(
              Number(document.body.dataset.journalLabelScans) + 1,
            );
            return names;
          },
        });
      }
      return map;
    };
  });
  const labelScans = () => page.locator('body').getAttribute('data-journal-label-scans');
  await page.getByRole('button', { name: /てちょうを ひらく/ }).tap();
  const dialog = page.getByRole('dialog', { name: '青森県の ちず' });
  const nationalMap = dialog.locator('.nq-amap-world');
  await expect(nationalMap).toHaveCount(0);
  await expect.poll(labelScans).toBe('1');
  const goalMap = await dialog.locator('.nq-amap-view').boundingBox();
  await dialog.getByRole('button', { name: 'ばしょ', exact: true }).tap();
  expect(await labelScans()).toBe('1');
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
  await expect.poll(labelScans).toBe('2');
  const goal = dialog.locator('.nq-journal-goal').first();
  await expect(goal).toBeVisible();
  await expect(goal.locator('.nq-journal-goal-text')).toHaveCSS('word-break', 'keep-all');
  await goal.tap();
  await expect(goal).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('.nq-journal-map-dot.is-selected')).toBeVisible();
  await expect(dialog.getByRole('img', { name: 'いま いる ところ' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const labels = dialog.locator('.nq-journal-region-label, .nq-journal-region-label rt');
  const markers = dialog.locator('.nq-journal-map-dot, .nq-journal-map-here');
  await expect(labels.filter({ hasText: '弘前城' })).toBeVisible();
  for (const marker of await markers.all()) {
    const pin = (await marker.boundingBox())!;
    for (const label of await labels.all()) {
      const text = (await label.boundingBox())!;
      expect(
        text.x + text.width <= pin.x ||
          pin.x + pin.width <= text.x ||
          text.y + text.height <= pin.y ||
          pin.y + pin.height <= text.y,
      ).toBe(true);
    }
  }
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
  expect(await labelScans()).toBe('2');
  await page.screenshot({ path: testInfo.outputPath('journal-landscape.png') });
  const mission = dialog.locator('.nq-journal-goal').filter({ hasText: 'リンゴロン' });
  await mission.press('z');
  await expect(mission).toHaveAttribute('aria-pressed', 'true');
  await track.press('z');
  await expect(track).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: /とじる/ }).press('z');
  const objective = page.locator('.nq-quest-objective');
  await expect(objective).toContainText('リンゴロン');
  await expect(objective).toHaveAttribute('aria-keyshortcuts', 'Z');
  await objective.press('z');
  await expect(dialog.locator('.nq-journal-goal').filter({ hasText: 'リンゴロン' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await dialog.getByRole('button', { name: /とじる/ }).press('z');
  await objective.tap();
  await expect(dialog.locator('.nq-journal-goal').filter({ hasText: 'リンゴロン' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(dialog.locator('.nq-journal-track')).toHaveAttribute('aria-pressed', 'true');
});
