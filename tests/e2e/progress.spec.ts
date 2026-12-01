import { expect, test, type Page } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

async function expectHeroStatsFit(page: Page) {
  const info = page.locator('.nq-party-info');
  const stats = info.locator('.nq-bag-hero-stat');
  await expect(stats).toHaveCount(6);
  await expect(info.getByRole('progressbar', { name: 'HP' })).toBeVisible();
  for (const label of [
    /理系.*こうげき/,
    /文系攻撃/,
    /理系.*ぼうぎょ/,
    /文系.*ぼうぎょ/,
    /すばやさ/,
    /かしこさ/,
  ])
    await expect(info).toContainText(label);
  await expect(stats.filter({ hasText: '文系攻撃' })).toHaveCount(1);
  await expect(info.locator('.nq-bag-hero-stat-grid')).not.toContainText(/[[\]]/);
  const [infoBox, statsBox] = await Promise.all([
    info.boundingBox(),
    info.locator('.nq-bag-hero-stat-grid').boundingBox(),
  ]);
  expect(infoBox).not.toBeNull();
  expect(statsBox).not.toBeNull();
  expect(statsBox!.x).toBeGreaterThanOrEqual(infoBox!.x);
  expect(statsBox!.x + statsBox!.width).toBeLessThanOrEqual(infoBox!.x + infoBox!.width + 1);
}

test('新規ゲームから2Dロードマップを開き、セーブ後に同じスロットを続行できる', async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  await page.goto('/?preview=roadmap-tree&resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 3/ }).click();
  await completeNewGameSetup(page, 'テスト');

  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'メニュー' }).click();
  const menuHome = page.locator('.nq-menu-home');
  await expect(menuHome).toBeVisible();
  for (const label of ['がくしゅう', 'まちがい', 'ずかん', 'もちもの・へんせい']) {
    await expect(menuHome.getByRole('button', { name: new RegExp(label) })).toBeVisible();
  }
  for (const card of await menuHome.locator('.nq-menu-card').all()) {
    const cardBox = await card.boundingBox();
    const labelBox = await card.locator('.nq-menu-card-label').boundingBox();
    expect(cardBox).not.toBeNull();
    expect(labelBox).not.toBeNull();
    expect(labelBox!.x).toBeGreaterThanOrEqual(cardBox!.x);
    expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
  }
  const bagLabel = menuHome.locator('.nq-menu-card-party .nq-menu-card-label');
  const bagLabelBox = await bagLabel.boundingBox();
  expect(bagLabelBox).not.toBeNull();
  expect(bagLabelBox!.height).toBeLessThanOrEqual(40);
  await menuHome.getByRole('button', { name: /もちもの・へんせい/ }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(menuHome.getByRole('button', { name: /ずかん/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menuHome.getByRole('button', { name: /もちもの・へんせい/ })).toBeFocused();
  await expect(page.getByRole('button', { name: /セーブ/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /ほごしゃ/ })).toBeVisible();
  await page.getByRole('button', { name: /セーブ/ }).click();
  await page.getByRole('menuitem', { name: /いいえ$/ }).click();
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath('menu-home.png') });
  await menuHome.getByRole('button', { name: /がくしゅう/ }).click();
  const roadmap = page.getByRole('region', { name: 'がくしゅうロードマップ' });
  await expect(roadmap).toBeVisible();
  const allSubjects = page.getByRole('button', { name: 'ぜんきょうか' });
  const allSubjectsOverview = page.locator('.nq-roadmap-overview');
  await expect(allSubjects).toHaveAttribute('aria-pressed', 'true');
  await expect(allSubjectsOverview).toBeVisible();
  await expect(page.locator('.nq-roadmap-toolbar')).toBeVisible();
  await expect(page.locator('.nq-roadmap-period-range')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-filter-row')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-grade-row')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-term-row')).toHaveCount(0);
  const [toolbarBox, subjectTabsBox] = await Promise.all([
    page.locator('.nq-roadmap-toolbar').boundingBox(),
    page.locator('.nq-roadmap-subjects').boundingBox(),
  ]);
  expect(toolbarBox).not.toBeNull();
  expect(subjectTabsBox).not.toBeNull();
  expect(
    toolbarBox!.y + toolbarBox!.height - (subjectTabsBox!.y + subjectTabsBox!.height),
  ).toBeLessThanOrEqual(8);
  await expect(page.locator('.nq-roadmap-subject-name')).toContainText([
    'ぜんきょうか',
    'こくご',
    'さんすう',
    'せいかつか',
  ]);
  for (const label of ['りか', 'しゃかい', 'えいご']) {
    await expect(page.getByRole('button', { name: new RegExp(`^${label} `) })).toHaveCount(0);
  }
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-normal-mode.png') });
  const recommendation = page.locator('.nq-roadmap-recommendation');
  await expect(recommendation).toContainText('つぎの おすすめ');
  await expect(allSubjectsOverview).toContainText('つぎ：');
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-overview.png') });
  await page.getByRole('button', { name: /^さんすう・いまは/ }).click();
  await expect(roadmap).toContainText('10までのかず');
  const selection = page.locator('.nq-roadmap-selection');
  const currentUnit = page.locator('.nq-roadmap-current');
  await expect(selection).not.toContainText('いまの もくひょう');
  await expect(selection).toContainText('10までのかず');
  await expect(selection.locator('.nq-roadmap-skill').filter({ hasText: 'たしざんぎり' })).toContainText(
    /0 \/ 19/,
  );
  await expect(currentUnit).not.toHaveAttribute('aria-pressed', /.+/);
  await expect(currentUnit).toHaveAttribute('aria-label', /えらんでいる/);
  await expect(page.locator('.nq-roadmap-gesture-hint')).toContainText('ドラッグ');
  const practice = page.locator('.nq-roadmap-practice');
  await expect(practice).toBeVisible();
  const [currentSelectionBox, practiceBox, currentShellBox] = await Promise.all([
    selection.boundingBox(),
    practice.boundingBox(),
    page.locator('.nq-roadmap-map-shell').boundingBox(),
  ]);
  expect(currentSelectionBox).not.toBeNull();
  expect(practiceBox).not.toBeNull();
  expect(currentShellBox).not.toBeNull();
  expect(practiceBox!.x).toBeGreaterThanOrEqual(currentSelectionBox!.x);
  expect(practiceBox!.x + practiceBox!.width).toBeLessThanOrEqual(
    currentSelectionBox!.x + currentSelectionBox!.width,
  );
  expect(currentSelectionBox!.width / currentShellBox!.width).toBeGreaterThan(0.26);
  expect(currentSelectionBox!.width / currentShellBox!.width).toBeLessThan(0.31);
  await expect(page.getByRole('button', { name: /20までの かず/ })).toHaveCount(0);
  const frontier = page.getByRole('button', { name: /ひらく じょうけん 0\/1/ }).first();
  await expect(frontier).toBeEnabled();
  await expect(frontier).toHaveAttribute('aria-label', /0\/1/);
  await frontier.focus();
  await page.keyboard.press('Enter');
  await expect(frontier).not.toHaveAttribute('aria-pressed', /.+/);
  await expect(frontier).toHaveAttribute('aria-label', /えらんでいる/);
  await expect(selection.locator('.nq-roadmap-prerequisites')).toContainText('0/1');
  await expect(selection.locator('.nq-roadmap-prerequisites')).toContainText('まだ');
  await expect(selection.locator('.nq-roadmap-selection-name')).toContainText('まだ');
  await expect(selection.locator('.nq-roadmap-prerequisite')).toHaveRole('button');
  await expect(page.locator('.nq-roadmap-practice')).toHaveCount(0);
  const [lockedMapBox, lockedNodeBox, lockedSelectionBox] = await Promise.all([
    page.locator('.nq-roadmap-map').boundingBox(),
    frontier.boundingBox(),
    selection.boundingBox(),
  ]);
  expect(lockedMapBox).not.toBeNull();
  expect(lockedNodeBox).not.toBeNull();
  expect(lockedSelectionBox).not.toBeNull();
  const lockedShellBox = await page.locator('.nq-roadmap-map-shell').boundingBox();
  expect(lockedShellBox).not.toBeNull();
  expect(lockedSelectionBox!.x + lockedSelectionBox!.width).toBeLessThanOrEqual(lockedMapBox!.x);
  expect(Math.abs(lockedSelectionBox!.height - lockedMapBox!.height)).toBeLessThan(2);
  expect(lockedSelectionBox!.width / lockedShellBox!.width).toBeGreaterThan(0.26);
  expect(lockedSelectionBox!.width / lockedShellBox!.width).toBeLessThan(0.31);
  expect(lockedNodeBox!.x).toBeGreaterThanOrEqual(lockedMapBox!.x);
  expect(lockedNodeBox!.x + lockedNodeBox!.width).toBeLessThanOrEqual(lockedMapBox!.x + lockedMapBox!.width);
  expect(lockedNodeBox!.y).toBeGreaterThanOrEqual(lockedMapBox!.y);
  expect(lockedNodeBox!.y + lockedNodeBox!.height).toBeLessThanOrEqual(
    lockedMapBox!.y + lockedMapBox!.height,
  );
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-locked-condition.png') });
  await currentUnit.click();
  await expect(page.locator('.nq-roadmap-practice')).toBeVisible();
  const map = page.locator('.nq-roadmap-map');
  const mapShell = page.locator('.nq-roadmap-map-shell');
  const canvas = page.locator('.nq-roadmap-canvas');
  await expect(page.locator('.nq-roadmap-map-tools')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-zoom-out')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-zoom-value')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-zoom-in')).toHaveCount(0);
  await expect(page.locator('.nq-roadmap-reset')).toHaveCount(0);
  await map.dispatchEvent('wheel', { ctrlKey: true, deltaY: 500, clientX: 240, clientY: 200 });
  await expect(page.locator('.nq-roadmap-gesture-hint')).toHaveCount(0);
  await expect(canvas).toHaveAttribute('style', /scale\(0\.2\)/);
  await expect(mapShell).toHaveAttribute('data-zoom-detail', 'overview');
  await expect(currentUnit.locator('.nq-roadmap-node-name')).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-20-percent.png') });
  await map.dispatchEvent('wheel', { ctrlKey: true, deltaY: -160, clientX: 240, clientY: 200 });
  await expect(canvas).toHaveAttribute('style', /scale\(1\)/);
  await expect(mapShell).toHaveAttribute('data-zoom-detail', 'detail');
  await frontier.dispatchEvent('click');
  await currentUnit.dispatchEvent('click');
  const [mapBox, currentNodeBox, selectionBox] = await Promise.all([
    map.boundingBox(),
    currentUnit.boundingBox(),
    selection.boundingBox(),
  ]);
  expect(mapBox).not.toBeNull();
  expect(currentNodeBox).not.toBeNull();
  expect(selectionBox).not.toBeNull();
  expect(
    Math.abs(currentNodeBox!.x + currentNodeBox!.width / 2 - (mapBox!.x + mapBox!.width / 2)) +
      Math.abs(currentNodeBox!.y + currentNodeBox!.height / 2 - (mapBox!.y + mapBox!.height / 2)),
  ).toBeGreaterThan(8);

  await map.click({ position: { x: 12, y: 12 } });
  await expect(selection).toHaveCount(0);
  const [expandedMapBox, expandedShellBox] = await Promise.all([map.boundingBox(), mapShell.boundingBox()]);
  expect(expandedMapBox).not.toBeNull();
  expect(expandedShellBox).not.toBeNull();
  expect(Math.abs(expandedMapBox!.width - expandedShellBox!.width)).toBeLessThan(2);
  await currentUnit.click();
  await expect(selection).toBeVisible();

  const beforeWheel = await canvas.getAttribute('style');
  await map.dispatchEvent('wheel', { deltaX: 32, deltaY: 48 });
  await expect.poll(() => canvas.getAttribute('style')).not.toBe(beforeWheel);
  await map.dispatchEvent('wheel', { ctrlKey: true, deltaY: -20, clientX: 240, clientY: 200 });
  await expect(canvas).toHaveAttribute('style', /scale\(1\.1\)/);

  await map.dispatchEvent('pointerdown', {
    pointerId: 1,
    pointerType: 'touch',
    button: 0,
    clientX: 180,
    clientY: 200,
  });
  await map.dispatchEvent('pointerdown', {
    pointerId: 2,
    pointerType: 'touch',
    button: 0,
    clientX: 280,
    clientY: 200,
  });
  await map.dispatchEvent('pointermove', {
    pointerId: 2,
    pointerType: 'touch',
    clientX: 320,
    clientY: 200,
  });
  await expect(canvas).toHaveAttribute('style', /scale\(1\.5/);
  await map.dispatchEvent('pointerup', { pointerId: 2, pointerType: 'touch' });
  await map.dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch' });
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-gestures.png') });
  await allSubjects.click();
  await expect(allSubjectsOverview).toBeVisible();
  await page.setViewportSize({ width: 640, height: 540 });
  await expect(allSubjects).toBeVisible();
  await expect(allSubjectsOverview).toBeVisible();
  await page.getByRole('button', { name: /もどる/ }).click();
  await expect(menuHome).toBeVisible();
  await menuHome.getByRole('button', { name: /ずかん/ }).click();
  await expect(page.getByRole('button', { name: 'マナビモノ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'とくさん' })).toBeVisible();
  const dexRegions = page.getByLabel(/^(?:地方|ちほう)ごとの ずかん$/);
  await expect(dexRegions.getByRole('option')).toHaveCount(9);
  const regionBox = await dexRegions.boundingBox();
  expect(regionBox).not.toBeNull();
  expect(regionBox!.height).toBeCloseTo(
    (await page.getByRole('button', { name: 'マナビモノ' }).boundingBox())!.height,
    0,
  );
  await expect(page.locator('.nq-dex-grid')).toBeVisible();
  const dexCard = page.locator('.nq-dex-grid .nq-opt').first();
  const dexCardBox = await dexCard.boundingBox();
  expect(dexCardBox).not.toBeNull();
  expect(dexCardBox!.width).toBeGreaterThanOrEqual(80);
  await expect(dexCard.locator('.nq-dex-card-number')).toHaveText(/^No\.\d{3}$/);
  await expect(page.locator('.nq-dex-info')).toHaveCount(0);
  await dexRegions.selectOption('');
  await expect(page.locator('.nq-dex-card-number').nth(9)).toHaveText('No.010');
  await dexRegions.selectOption('tohoku');
  await expect(dexRegions).toHaveValue('tohoku');
  await page.getByRole('button', { name: 'とくさん' }).click();
  await expect(page.getByRole('button', { name: /もどる/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /とじる/ })).toHaveCount(0);
  await page.getByRole('button', { name: /もどる/ }).click();
  await expect(menuHome).toBeVisible();
  await expect(page.getByRole('button', { name: /とじる/ })).toBeVisible();
  await menuHome.getByRole('button', { name: /もちもの・へんせい/ }).click();
  await expect(page.locator('.nq-bag-grid .nq-bag-cell')).toHaveCount(9);
  const heroCell = page.getByRole('button', { name: 'テスト' });
  const bagWindow = page.locator('.nq-wmap-box');
  const openWidth = await bagWindow.evaluate((el) => el.getBoundingClientRect().width);
  await expect(page.locator('.nq-party-info')).toBeVisible();
  await heroCell.click();
  await expect(page.locator('.nq-party-info')).toBeVisible();
  await expectHeroStatsFit(page);
  await page.setViewportSize({ width: 960, height: 540 });
  await expectHeroStatsFit(page);
  await page.screenshot({ path: testInfo.outputPath('bag-stat-labels.png') });
  await page.setViewportSize({ width: 640, height: 540 });
  await heroCell.click();
  await expect(page.locator('.nq-party-info')).toBeVisible();
  await expect(page.getByRole('button', { name: /とじる/ })).toBeVisible();
  await expect.poll(() => bagWindow.evaluate((el) => el.getBoundingClientRect().width)).toBe(openWidth);
  await page.screenshot({ path: testInfo.outputPath('bag-details-visible.png') });
  await heroCell.click();
  await expect(page.locator('.nq-party-info')).toBeVisible();
  const storedWeapon = page.locator('.nq-bag-reserve-tile[data-bag-key="inv:common-renshu-no-bou"]');
  await storedWeapon.click();
  await storedWeapon.dragTo(page.locator('.nq-bag-empty').first());
  const starterWeapon = page.getByRole('button', { name: 'れんしゅうの ぼう' });
  await expect(starterWeapon).toBeVisible();
  await page.locator('.nq-bag-empty[data-cell-x="0"][data-cell-y="2"]').click();
  await expect(starterWeapon).toHaveCSS('grid-column-start', '1');
  await expect(starterWeapon).toHaveCSS('grid-row-start', '3');
  await page.screenshot({ path: testInfo.outputPath('bag-moved.png') });
  await page.getByRole('button', { name: /とじる/ }).click();
  await expect(menuHome).toBeVisible();
  await page.getByRole('button', { name: /とじる/ }).click();

  await page.setViewportSize({ width: 960, height: 540 });
  await page.getByRole('button', { name: 'かいはつしゃ' }).click();
  await expect(page.locator('.nq-dlg')).toBeVisible();
  for (let step = 0; step < 3 && (await page.locator('.nq-dlg').isVisible()); step += 1) {
    await page.locator('.nq-dlg').click();
    await page.waitForTimeout(100);
  }
  await expect(page.locator('.nq-dlg')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'かいはつしゃ ON' })).toBeVisible();
  await expect(async () => {
    await page.getByRole('button', { name: 'メニュー' }).click();
    await expect(menuHome).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000, intervals: [500, 1_000] });
  await menuHome.getByRole('button', { name: /がくしゅう/ }).click();
  await expect(roadmap).toBeVisible();
  await expect(page.locator('.nq-roadmap-grade-row')).toBeVisible();
  await expect(page.locator('.nq-roadmap-term-row')).toBeVisible();
  await expect(page.locator('.nq-roadmap-grade')).toHaveCount(7);
  await expect(page.locator('.nq-roadmap-term')).toHaveCount(4);
  for (const label of ['こくご', 'さんすう', 'りか', 'しゃかい', 'せいかつ', 'えいご']) {
    await expect(page.getByRole('button', { name: new RegExp(`^${label} `) })).toBeVisible();
  }
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-developer-mode.png') });
  await page.locator('.nq-menu-back').click();
  await expect(menuHome).toBeVisible();
  await page.locator('.nq-menu-close').click();

  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await expect(page.getByRole('button', { name: /^スロット 3 .*Lv/ })).toBeVisible();
  await page.getByRole('button', { name: /^スロット 3 .*Lv/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 20_000 });
});

test('手動セーブのあとにホームへ戻り、同じ冒険を再開できる', async ({ page }) => {
  // 初回起動と新規ゲームの導入、2回のセーブ、再開までを含む。
  test.setTimeout(120_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: 'はじめから' }).click();
  await page.getByRole('button', { name: /^スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  const menu = page.getByRole('button', { name: 'メニュー', exact: true });
  for (const answer of ['いいえ', 'はい']) {
    await menu.click({ timeout: 30000 });
    await page.getByRole('button', { name: /セーブ/ }).click();
    await expect(page.locator('.nq-dlg')).toContainText(/ホームに.*りますか/);
    await page.getByRole('menuitem', { name: new RegExp(answer + '$') }).click();
  }
  await page.getByRole('menuitem', { name: 'つづきから' }).click({ timeout: 30000 });
  await page.getByRole('button', { name: /^スロット 1 .*Lv/ }).click();
  await expect(menu).toBeVisible({ timeout: 30000 });
});
