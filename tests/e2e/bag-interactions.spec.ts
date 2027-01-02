import { expect, test, type Page } from '@playwright/test';
import xp from '../../content/balance/xp.json' with { type: 'json' };
import { createNewGame } from '../../src/core/state/newGame';
import { completeNewGameSetup, seedFirstSaveSlot } from './newGame';

const pageErrors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const errors: string[] = [];
  pageErrors.set(page, errors);
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(({ page }) => {
  expect(pageErrors.get(page)).toEqual([]);
});

async function seedLevelCapUnlock(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('saves', 'readwrite');
      const store = transaction.objectStore('saves');
      const request = store.get('save:1');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const state = request.result;
        state.player.level = 10;
        state.player.levelCap = 10;
        state.player.xp = 9564;
        state.inventory['learning-fragment'] = 3;
        state.inventory['trial-core'] = 1;
        state.dex.monsters = ['iwate-kagurabi'];
        state.progress.counters['story.prologue'] = 1;
        state.progress.counters['story.hero-identity'] = 1;
        delete state.progress.counters['tutorial.battle-basics.pending'];
        if (!state.progress.eventsDone.includes('tutorial.battle-basics'))
          state.progress.eventsDone.push('tutorial.battle-basics');
        state.updatedAt = Date.now();
        store.put(state, 'save:1');
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  });
}

test('A案の詳細を保ち、装備をクリックとドラッグで追加・移動・取り外しできる', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: /もちもの・へんせい/ }).click();
  const bag = page.getByRole('dialog', { name: /もちもの・へんせい/ });
  const reserve = bag.locator('.nq-bag-reserve-grid');
  const storedWeapon = reserve.locator('[data-bag-key="inv:common-renshu-no-bou"]');
  await expect(bag.locator('[data-bag-key="hero"]')).toBeFocused();
  await expect(bag.locator('.nq-party-skills')).toHaveCount(0);
  await expect(bag.locator('.nq-bag-hero-bars .nq-bag-hero-bar')).toHaveCount(2);
  await expect(bag.locator('.nq-bag-hero-stat')).toHaveCount(6);
  await expect(bag.locator('.nq-bag-hero-cap')).toHaveText('10');
  await expect(bag.locator('.nq-bag-hero-cap-row')).toContainText('Max 200');
  await expect(bag.locator('.nq-bag-hero-materials')).toContainText('0/3');
  expect(await bag.locator('.nq-party-info').evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(
    true,
  );
  await page.screenshot({ path: testInfo.outputPath('hero-details-b.png') });
  await bag.getByRole('button', { name: 'どうぐ', exact: true }).click();
  await page.keyboard.press('ArrowDown');
  await expect(bag.locator('.nq-party-info')).toContainText('テスト');
  await expect(storedWeapon).toHaveCount(0);
  await bag.getByRole('button', { name: 'そうび', exact: true }).click();
  await page.keyboard.press('ArrowDown');
  await expect(bag.locator('.nq-party-info')).toContainText('りんごのぼう');
  await expect(bag.locator('.nq-bag-detail-count')).toHaveText('×1');
  await expect(bag.locator('.nq-bag-detail-kind')).toContainText('ぶき');
  await expect(bag.locator('.nq-bag-effects')).toContainText('こうか');
  await expect(bag.locator('.nq-bag-effect-value')).toHaveText(['+1', '+1']);
  await expect(bag.locator('.nq-party-art img')).toHaveAttribute('src', /.+/);
  await page.screenshot({ path: testInfo.outputPath('bag-detail-weapon.png') });
  await bag.getByRole('button', { name: 'どうぐ', exact: true }).click();
  await expect(bag.locator('.nq-party-info')).toContainText('テスト');
  await bag.getByRole('button', { name: 'ぜんぶ', exact: true }).click();
  await expect(bag).toHaveAttribute('aria-modal', 'true');
  const categories = bag.locator('.nq-bag-filters button');
  await expect(categories).toHaveCount(5);
  expect(
    await categories.evaluateAll((buttons) =>
      buttons.every(
        (button) =>
          button instanceof HTMLButtonElement &&
          parseFloat(getComputedStyle(button).fontSize) >= 12 &&
          button.offsetWidth >= 48 &&
          button.offsetHeight >= 48 &&
          button.scrollWidth <= button.clientWidth + 1,
      ),
    ),
  ).toBe(true);
  await expect(bag.locator(':scope > .nq-bag-message')).toHaveCount(0);
  await expect(bag.getByRole('status')).toHaveCount(0);
  for (const [width, height] of [
    [960, 540],
    [640, 540],
    [320, 568],
    [768, 1024],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    const [left, board, detail] = await Promise.all([
      reserve.boundingBox(),
      bag.locator('.nq-bag-grid').boundingBox(),
      bag.locator('.nq-bag-details').boundingBox(),
    ]);
    expect(left!.x + left!.width).toBeLessThanOrEqual(board!.x);
    expect(board!.x + board!.width).toBeLessThanOrEqual(detail!.x);
    expect(await bag.locator('.nq-party-info').evaluate((el) => el.clientHeight)).toBeGreaterThan(120);
    expect(await bag.locator('.nq-bag-body').evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(
      true,
    );
    const filters = bag.locator('.nq-bag-filters');
    expect(await filters.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(
      await filters
        .locator('button')
        .evaluateAll((buttons) => new Set(buttons.map((b) => (b as HTMLElement).offsetTop)).size),
    ).toBe(1);
    await expect(storedWeapon).toBeVisible();
  }
  await page.setViewportSize({ width: 960, height: 540 });
  await storedWeapon.click();
  await storedWeapon.click();
  await storedWeapon.press('Enter');
  await storedWeapon.press('Space');
  await expect(bag.locator('.nq-party-info')).toContainText('りんごのぼう');
  await expect(bag.getByRole('status')).toHaveCount(0);
  await expect(bag.locator('.nq-bag-grid [data-bag-key="hero"]')).not.toHaveClass(/nq-bag-drop-ok/);
  await expect(bag.locator('.nq-bag-empty[data-cell-x="0"][data-cell-y="2"]')).toHaveClass(/nq-bag-drop-ok/);
  await storedWeapon.dragTo(bag.locator('.nq-bag-grid [data-bag-key="hero"]'));
  await expect(bag.getByRole('status')).toContainText('そこには おけない');
  await expect(storedWeapon).toBeVisible();
  await bag.getByRole('button', { name: 'そうびする', exact: true }).click();
  const weapon = bag.locator('.nq-bag-grid [data-bag-key="eq:weapon"]');
  await expect(weapon).toBeVisible();
  await expect(bag.locator('.nq-party-info')).toContainText('りんごのぼう');
  await bag.locator('.nq-bag-toggle').click();
  await expect(storedWeapon).toBeVisible();
  await storedWeapon.dragTo(bag.locator('.nq-bag-empty[data-cell-x="0"][data-cell-y="2"]'));
  await expect(weapon).toHaveCSS('grid-column-start', '1');
  await expect(weapon).toHaveCSS('grid-row-start', '3');
  await expect(weapon).toBeVisible();
  await weapon.click();
  await bag.locator('.nq-bag-empty').first().click();
  await expect(weapon).toHaveCSS('grid-column-start', '1');
  await weapon.dragTo(reserve);
  await expect(storedWeapon).toBeVisible();
  await storedWeapon.click();
  await bag.locator('.nq-bag-empty[data-cell-x="0"][data-cell-y="2"]').click();
  await expect(weapon).toHaveCSS('grid-row-start', '3');
  await bag.getByRole('button', { name: /とじる/ }).click();
  await page.getByRole('button', { name: /セーブ/ }).click();
  await page.reload();
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1.*Lv/ }).click();
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();
  await page.getByRole('button', { name: /もちもの・へんせい/ }).click();
  await expect(weapon).toHaveCSS('grid-column-start', '1');
  await expect(weapon).toHaveCSS('grid-row-start', '3');
  await page.screenshot({ path: testInfo.outputPath('bag-a-equipment.png') });
});

async function seedBagItems(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('nihonquest');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      const store = tx.objectStore('saves');
      const r = store.get('save:1');
      r.onsuccess = () => {
        const s = r.result;
        const packed = [
          'hiroshima-setoda-lemon',
          'hokkaido-tokachi-jagaimo',
          'gifu-fuyugaki',
          'shiga-omiushi',
          'gunma-tsumagoi-kyabetsu',
          'akita-kiritanpo',
        ];
        for (const id of [...packed, 'aomori-ringo', 'learning-fragment', 'aomori-ringo-no-yoroi'])
          s.inventory[id] = 3;
        s.party.bagItems = packed;
        s.party.owned.push({ uid: 'bag-test', monsterId: 'iwate-kagurabi', level: 1, levelCap: 10, xp: 0 });
        s.party.owned.push({
          uid: 'large-test',
          monsterId: 'tohoku-boss-rokufuyu',
          level: 1,
          levelCap: 10,
          xp: 0,
        });
        s.progress.counters['story.prologue'] = 1;
        s.progress.counters['story.hero-identity'] = 1;
        delete s.progress.counters['tutorial.battle-basics.pending'];
        if (!s.progress.eventsDone.includes('tutorial.battle-basics'))
          s.progress.eventsDone.push('tutorial.battle-basics');
        store.put(s, 'save:1');
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  });
}

test('どうぐが増えても詳細と操作を保ち、クリック追加・指定位置・保存復元が動く', async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: 'はじめから' }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled();
  await seedBagItems(page);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1.*Lv/ }).click();
  const openBag = async () => {
    await page.getByRole('button', { name: 'メニュー', exact: true }).click();
    await page.getByRole('button', { name: /もちもの・へんせい/ }).click();
  };
  await openBag();
  const bag = page.getByRole('dialog', { name: /もちもの・へんせい/ });
  const apple = bag.locator('[data-bag-key="item:aomori-ringo"]');
  const tiles = bag.locator('.nq-bag-reserve-tile');
  expect(await tiles.count()).toBeGreaterThanOrEqual(5);
  await tiles.nth(0).click();
  await expect(tiles.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(tiles.nth(4)).toHaveAttribute('aria-pressed', 'true');
  await expect(tiles.nth(4)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(tiles.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(tiles.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tiles.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(tiles.nth(1)).toBeFocused();
  await bag.locator('[data-bag-key="hero"]').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(tiles.last()).toBeFocused();
  await expect(tiles.last()).toHaveAttribute('aria-pressed', 'true');
  const filters = bag.locator('.nq-bag-filters');
  await filters.getByRole('button', { name: 'なかま' }).click();
  await expect(tiles).toHaveCount(2);
  await tiles.first().click();
  await page.keyboard.press('ArrowRight');
  await expect(tiles.last()).toBeFocused();
  await expect(tiles.last()).toHaveAttribute('aria-pressed', 'true');
  const toolFilter = filters.getByRole('button', { name: 'どうぐ' });
  await toolFilter.press('Enter');
  await expect(toolFilter).toHaveAttribute('aria-pressed', 'true');
  await expect(bag.locator('[data-bag-key="hero"]')).toHaveClass(/nq-focus/);
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  await expect(toolFilter).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(filters.getByRole('button', { name: 'そうび' })).toBeFocused();
  await filters.getByRole('button', { name: 'ぜんぶ' }).click();
  await expect(apple).toHaveAccessibleName('りんご');
  await expect(bag.locator('.nq-bag-reserve-name')).toHaveCount(0);
  await apple.click();
  await apple.click();
  await expect(bag.locator('.nq-bag-effects')).toContainText('HP');
  await expect(bag.locator('.nq-party-art img')).toHaveAttribute('src', /.+/);
  await page.screenshot({ path: testInfo.outputPath('bag-detail-apple.png') });
  for (const [width, height] of [
    [960, 540],
    [640, 540],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    expect(await bag.locator('.nq-party-info').evaluate((el) => el.clientHeight)).toBeGreaterThan(120);
    expect(await bag.locator('.nq-bag-body').evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(
      true,
    );
    await expect(bag.locator('.nq-bag-toggle')).toBeVisible();
    await expect(bag.locator('.nq-bag-toggle')).toHaveCSS('font-size', '18px');
    await expect(bag.locator('.nq-bag-toggle')).toHaveCSS('white-space', 'nowrap');
    expect(await bag.locator('.nq-bag-toggle').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const cardSizes = await bag.locator('.nq-bag-reserve-tile').evaluateAll((cards) =>
      cards.map((card) => ({
        height: (card as HTMLElement).offsetHeight,
        width: (card as HTMLElement).offsetWidth,
        fits: card.scrollHeight <= card.clientHeight + 1 && card.scrollWidth <= card.clientWidth + 1,
      })),
    );
    expect(
      await bag
        .locator('.nq-bag-reserve-grid')
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
    ).toBe(4);
    expect(new Set(cardSizes.map((card) => card.height)).size).toBe(1);
    expect(new Set(cardSizes.map((card) => card.width)).size).toBe(1);
    expect(cardSizes.every((card) => card.fits)).toBe(true);
    expect(cardSizes.every((card) => Math.abs(card.width - card.height) <= 1)).toBe(true);
  }
  await page.setViewportSize({ width: 960, height: 540 });
  await bag.locator('.nq-bag-toggle').click();
  const packedApple = bag.locator('.nq-bag-packed [data-bag-key="item:aomori-ringo"]');
  await expect(packedApple).toBeVisible();
  await packedApple.focus();
  await page.keyboard.down('z');
  await expect(packedApple).toHaveCount(0);
  await apple.focus();
  await page.keyboard.down('z');
  await expect(packedApple).toHaveCount(0);
  await page.keyboard.up('z');
  await page.keyboard.press('z');
  await expect(packedApple).toBeVisible();
  await expect(bag.locator('.nq-party-info')).toContainText('りんご');
  await apple.dragTo(bag.locator('.nq-bag-empty').first());
  await expect(bag.locator('.nq-bag-packed [data-bag-key="item:aomori-ringo"]')).toHaveCount(1);
  await expect(bag.getByRole('status')).toContainText('どうぐは マスを');
  await bag.getByRole('button', { name: /(?:前|まえ)の どうぐを/ }).click();
  await bag.getByRole('button', { name: /(?:次|つぎ)の どうぐを/ }).press('z');
  expect(await bag.locator('.nq-bag-packed').evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.screenshot({ path: testInfo.outputPath('bag-a-many-items.png') });
  await bag.locator('[data-bag-key="inv:aomori-ringo-no-yoroi"]').click();
  await expect(bag.locator('.nq-bag-toggle')).toBeDisabled();
  await expect(bag.locator('.nq-party-info')).toContainText(/東北|とうほく/);
  await bag.locator('[data-bag-key="item:learning-fragment"]').click();
  await expect(bag.locator('.nq-bag-toggle')).toBeDisabled();
  await bag.locator('[data-bag-key="mon:large-test"]').click();
  await bag.locator('[data-cell-x="2"][data-cell-y="2"]').click();
  await expect(bag.getByRole('status')).toContainText('そこには おけない');
  await expect(bag.locator('.nq-bag-grid [data-bag-key="mon:large-test"]')).toHaveCount(0);
  await bag.locator('[data-bag-key="mon:bag-test"]').click();
  await bag.locator('[data-cell-x="2"][data-cell-y="2"]').click();
  await expect(bag.locator('.nq-bag-grid [data-bag-key="mon:bag-test"]')).toHaveCSS('grid-column-start', '3');
  await expect(bag.locator('.nq-bag-grid [data-bag-key="mon:bag-test"]')).toHaveCSS('grid-row-start', '3');
  await bag.getByRole('button', { name: /とじる/ }).click();
  await page.getByRole('button', { name: /セーブ/ }).click();
  await page.reload();
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1.*Lv/ }).click();
  await openBag();
  await expect(bag.locator('.nq-bag-packed [data-bag-key="item:aomori-ringo"]')).toHaveCount(1);
  await expect(bag.locator('.nq-bag-grid [data-bag-key="mon:bag-test"]')).toHaveCSS('grid-row-start', '3');
});

test.describe('レベル上限のタッチ操作', () => {
  test.use({ hasTouch: true });

  test('主人公の個体上限をタッチで解放し、図鑑では既知種族だけ上限を読める', async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    await page.goto('/?resetSaves=1');
    await page.getByRole('menuitem', { name: /はじめから/ }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await completeNewGameSetup(page, 'テスト');
    const storySkip = page.getByRole('button', { name: 'スキップ' });
    if (await storySkip.isVisible()) await storySkip.click();
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });

    await page.reload();
    await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled({ timeout: 30_000 });
    await seedLevelCapUnlock(page);
    await page.getByRole('menuitem', { name: 'つづきから' }).click();
    await page.getByRole('button', { name: /スロット 1.*Lv/ }).click();
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'メニュー' }).click();
    const menu = page.getByRole('dialog', { name: 'メニュー' });
    await menu.getByRole('button', { name: /もちもの・へんせい/ }).click();
    const bag = page.getByRole('dialog', { name: /もちもの・へんせい/ });
    await bag.getByRole('button', { name: 'テスト' }).click();
    await expect(bag.locator('.nq-party-sub')).toContainText('Lv10 / 10');
    await expect(bag.locator('.nq-bag-hero-growth')).toContainText('200');
    await expect(bag.locator('.nq-bag-hero-cap')).toHaveText('10');
    await expect(bag.locator('.nq-party-info')).toContainText('3/3');
    await expect(bag.locator('.nq-party-info')).toContainText('1/1');

    const grow = bag.getByRole('button', { name: /そだてる/ });
    const growBox = await grow.boundingBox();
    expect(growBox).not.toBeNull();
    expect(growBox!.height).toBeGreaterThanOrEqual(48);
    await grow.focus();
    await expect(grow).toBeFocused();
    await page.touchscreen.tap(growBox!.x + growBox!.width / 2, growBox!.y + growBox!.height / 2);
    await expect(bag.locator('.nq-party-msg')).toContainText('10 → 20');
    await expect(bag.locator('.nq-party-sub')).toContainText(/Lv1[1-9] \/ 20/);
    await expect(bag.locator('.nq-bag-hero-cap')).toHaveText('20');
    await expect(bag.locator('[data-bag-key="hero"]')).toHaveClass(/nq-focus/);
    await page.screenshot({ path: testInfo.outputPath('hero-level-cap-unlocked.png'), fullPage: true });

    await bag.getByRole('button', { name: /とじる/ }).click();
    await menu.getByRole('button', { name: /ずかん/ }).click();
    const regions = menu.locator('.nq-dex-region summary');
    await regions.click();
    await menu
      .locator('.nq-dex-region-options')
      .getByRole('button', { name: /東北|とうほく/ })
      .click();
    await menu.getByRole('button', { name: /カグラビ/ }).click();
    const detail = menu.locator('.nq-dex-info');
    const facts = detail.locator('.nq-dex-travel-facts dd');
    await expect(facts.nth(3)).toHaveText('Lv10');
    await expect(facts.nth(4)).toHaveText('Lv100');
    await page.screenshot({ path: testInfo.outputPath('dex-level-caps-known.png'), fullPage: true });
    await menu
      .getByRole('button', { name: /？？？/ })
      .first()
      .click();
    await expect(facts.nth(3)).toHaveText('？');
    await expect(facts.nth(4)).toHaveText('？');
    await page.screenshot({ path: testInfo.outputPath('dex-level-caps-hidden.png'), fullPage: true });
  });
});

for (const [device, viewport] of [
  ['iPhone 13', { width: 844, height: 390 }],
  ['Pixel 7', { width: 915, height: 412 }],
] as const) {
  test.describe(device, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test('控えが先頭のとき、バッグ内の仲間を先頭に指定できる', async ({ page }, info) => {
      // 低速な3D初期化とバッグ操作の制限時間を分ける。
      test.setTimeout(90_000);
      // seedFirstSaveSlot が再読み込みするので、初回はセーブ用の同一オリジンだけを用意する。
      await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
        times: 1,
      });
      await page.goto('/');
      const game = createNewGame({ name: 'ハル', grade: 1 });
      const levelCap = xp.hero.length;
      Object.assign(game.player, { level: levelCap - 1, levelCap, xp: xp.hero[levelCap - 1]! - 1 });
      game.progress.position = { x: 656, y: 1392 };
      Object.assign(game.progress.counters, {
        'story.prologue': 1,
        'story.hero-identity': 1,
        'story.aomori.first-wild': 2,
        'visit:aomori-field': 1,
      });
      game.progress.eventsDone.push('tutorial.battle-basics');
      game.party.owned = [
        { uid: 'lead-reserve', monsterId: 'iwate-kagurabi', level: 1, levelCap: 10, xp: 0 },
        { uid: 'lead-bag', monsterId: 'iwate-kagurabi', level: 1, levelCap: 10, xp: 0 },
      ];
      game.party.team = ['lead-bag'];
      game.party.reserve = ['lead-reserve'];
      game.party.activeUid = 'lead-reserve';
      game.party.bagPlacements['mon:lead-bag'] = { x: 2, y: 2, rotated: false };
      await seedFirstSaveSlot(page, game);
      await page.getByRole('menuitem', { name: 'つづきから' }).tap();
      await page.getByRole('button', { name: /スロット 1/ }).tap();
      await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true', {
        timeout: 30_000,
      });
      await test.step(
        'タップで先頭を変更し、バッグを開き直して確認する',
        async () => {
          await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
          const menu = page.getByRole('dialog', { name: 'メニュー', exact: true });
          const open = menu.getByRole('button', { name: /もちもの・へんせい/ });
          await open.tap();
          const bag = page.getByRole('dialog', { name: /もちもの・へんせい/ });
          const meters = bag.locator('.nq-bag-hero-bar-value');
          await expect(meters).toHaveCount(2);
          await expect(meters.last()).toHaveText(/^\d{7}\/\d{7}$/);
          expect(
            await meters.evaluateAll((values) =>
              values.every(
                (value) => value.scrollWidth <= value.clientWidth && value.scrollHeight <= value.clientHeight,
              ),
            ),
          ).toBe(true);
          const companion = bag.locator('.nq-bag-grid [data-bag-key="mon:lead-bag"]');
          const badge = companion.locator('.nq-bag-lead');
          await companion.tap();
          await expect(badge).toHaveCount(0);
          const setLead = bag.getByRole('button', { name: 'せんとうに' });
          await setLead.tap({ timeout: 5000 });
          await expect(badge).toHaveText('せんとう');
          await expect(setLead).toHaveCount(0);
          const lead = await page.evaluate(() => window.__nq.registry.get('game').party.activeUid);
          expect(lead).toBe('lead-bag');
          await page.screenshot({ path: info.outputPath('bag-lead.png') });
          const close = bag.getByRole('button', { name: /とじる/ });
          await close.tap();
          await expect(bag).toHaveCount(0);
          await expect(menu).toBeVisible();
          await open.tap();
          await expect(badge).toHaveText('せんとう');
          await close.press('z');
          await expect(bag).toHaveCount(0);
          await expect(menu).toBeVisible();
        },
        { timeout: 30_000 },
      );
    });
  });
}
