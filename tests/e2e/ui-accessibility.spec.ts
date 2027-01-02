import { expect, test, type Page } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

async function startGame(page: Page) {
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page);
}

for (const width of [640, 960]) {
  test(`主要UIは ${width}x540 に収まり、キーボードの現在位置が一致する`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 540 });
    await page.goto('/');

    const first = page.getByRole('menuitem').first();
    await expect(page.getByRole('menuitem')).toHaveCount(2);
    await expect(page.getByRole('menuitem', { name: /もんだいいちらん/ })).toHaveCount(0);
    await expect(page.getByText(/タップで けってい/)).toHaveCount(0);
    await expect(page.getByText(/キーボードは/)).toHaveCount(0);
    await expect(first).toBeFocused();
    const continueItem = page.getByRole('menuitem').nth(1);
    await expect(continueItem).toBeDisabled();
    await expect(continueItem).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(first).toBeFocused();
    await expect(page.locator('.nq-title-menu')).toHaveCSS('opacity', '1', { timeout: 5_000 });

    const layer = page.locator('#ui-layer');
    const box = await layer.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(541);
    const menuBox = await page.locator('.nq-title-menu').boundingBox();
    const creditBox = await page.locator('.nq-title-credit').boundingBox();
    expect(menuBox).not.toBeNull();
    expect(creditBox).not.toBeNull();
    expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(creditBox!.y);
    await page.screenshot({ path: `/tmp/nihonquest-title-${width}x540.png` });
  });
}

test.describe('タッチ端末', () => {
  test.use({ hasTouch: true });
  test('縦向きの小画面では横向き案内を表示する', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const notice = page.locator('#nq-orientation-notice');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('よこ');

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(notice).toBeHidden();
  });
});

test('横長スマホではゲーム画面を表示領域の高さまで拡大する', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');

  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(388);
  expect(box!.width).toBeGreaterThan(680);
});

test('新規ゲーム設定は大きな選択肢と読み上げ可能な選択状態を持つ', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();

  const setup = page.getByRole('dialog', { name: /たびの じゅんび/ });
  await expect(setup).toBeVisible();
  await expect(setup).toHaveAttribute('aria-modal', 'true');
  const firstControl = setup.getByRole('button', { name: 'たいけい：ふつう', exact: true });
  await expect(firstControl).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(setup.getByRole('button', { name: 'はじめる' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(firstControl).toBeFocused();
  await expect(setup.getByRole('img', { name: /しゅじんこうの みため/ })).toBeVisible();

  await expect(firstControl).toHaveAttribute('aria-pressed', 'true');
  await setup.getByRole('button', { name: 'つぎへ' }).click();
  const colorChoice = setup.getByRole('button', { name: /^かみ 2$/ });
  const shapeChoice = setup.getByRole('button', { name: /かみがた 1/ });
  const next = setup.getByRole('button', { name: 'つぎへ' });
  await expect(colorChoice).toHaveAttribute('aria-pressed', 'true');
  await expect(shapeChoice).toHaveAttribute('aria-pressed', 'true');
  for (const control of [colorChoice, shapeChoice, next]) {
    const box = await control.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  const lookBox = await setup.locator('.nq-new-game-look').boundingBox();
  const controlsBox = await setup.locator('.nq-look-controls').boundingBox();
  const actionsBox = await setup.locator('.nq-new-game-actions').boundingBox();
  expect(lookBox).not.toBeNull();
  expect(controlsBox).not.toBeNull();
  expect(actionsBox).not.toBeNull();
  expect(controlsBox!.y + controlsBox!.height).toBeLessThanOrEqual(lookBox!.y + lookBox!.height);
  expect(lookBox!.y + lookBox!.height).toBeLessThanOrEqual(actionsBox!.y);
  const hairStyleLabel = setup.locator('.nq-step-options').first().locator(':scope > span');
  const hairStyleLabelBox = await hairStyleLabel.boundingBox();
  expect(hairStyleLabelBox).not.toBeNull();
  expect(hairStyleLabelBox!.height).toBeLessThanOrEqual(36);
  await page.screenshot({ path: '/tmp/nihonquest-new-game-accessible.png' });
});

test('物語画面は読みやすい操作部と現在位置を持つ', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  // 自動送り後のコマと取り違えないよう、開始操作と同時にブラウザ内で初期位置を記録する。
  const [initialIndex] = await Promise.all([
    page.waitForFunction(
      () => document.querySelector('.nq-cutscene')?.getAttribute('data-scene-index'),
      undefined,
      { timeout: 30_000 },
    ),
    page.getByRole('button', { name: 'はじめる' }).click(),
  ]);
  expect(await initialIndex.jsonValue()).toBe('0');

  const story = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  const skip = story.getByRole('button', { name: 'スキップ' });
  const auto = story.getByRole('button', { name: /オート/ });
  await expect(story).toBeVisible({ timeout: 30_000 });
  await expect(story).toHaveAttribute('aria-modal', 'true');
  await expect(story).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(story.locator('.nq-cutscene-advance')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(auto).toBeFocused();
  // 初期位置とは別に、オートを止めた時点のコマと読み上げ用の現在位置を照合する。
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(auto).toHaveAttribute('aria-pressed', 'false');
  const pausedIndex = (await story.getAttribute('data-scene-index'))!;
  const progress = story.getByRole('progressbar');
  await expect(progress).toHaveAttribute('aria-valuemin', '1');
  await expect(progress).toHaveAttribute('aria-valuenow', String(Number(pausedIndex) + 1));
  const skipBox = await skip.boundingBox();
  expect(skipBox).not.toBeNull();
  expect(skipBox!.height).toBeGreaterThanOrEqual(48);
  expect(
    Number.parseFloat(await skip.evaluate((node) => getComputedStyle(node).fontSize)),
  ).toBeGreaterThanOrEqual(18);
  await expect(story.getByRole('button', { name: /オート/ })).toHaveCount(1);
  expect(
    Number.parseFloat(await auto.evaluate((node) => getComputedStyle(node).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  await expect(story).toHaveAttribute('data-scene-index', pausedIndex);
  await page.screenshot({ path: '/tmp/nihonquest-cutscene-accessible.png' });
});

test('メニューと保護者画面はモーダルとしてフォーカスを管理する', async ({ page }) => {
  // CI で全国図鑑の操作記録を取ると、1回のキー入力と要素の照合に各約3秒かかる。
  test.setTimeout(process.env.CI && process.env.E2E_PRODUCTION_BUILD === '1' ? 180_000 : 90_000);
  await startGame(page);
  const opener = page.getByRole('button', { name: 'メニュー' });
  const openerBox = await opener.boundingBox();
  expect(openerBox).not.toBeNull();
  expect(openerBox!.height).toBeGreaterThanOrEqual(48);
  await expect(opener).toHaveCSS('opacity', '1');
  await expect(page.locator('.nq-fhud-sub')).toHaveCount(0);
  expect(
    Number.parseFloat(
      await page.locator('.nq-mini-open').evaluate((node) => getComputedStyle(node).fontSize),
    ),
  ).toBeGreaterThanOrEqual(12);
  await opener.focus();
  await opener.click();

  const menu = page.getByRole('dialog', { name: 'メニュー' });
  await expect(menu.getByText('メニューを タップして えらぶ')).toHaveCount(0);
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute('aria-modal', 'true');
  await expect(menu.getByRole('group', { name: 'メニュー' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'がくしゅう' })).toBeFocused();
  await page.keyboard.press('Enter');
  const learning = page.getByRole('dialog', { name: /ロードマップ/ });
  await expect(learning).toBeVisible();
  const book = learning.locator('.nq-learning-book-sansu');
  await expect(book).toBeVisible();
  await book.focus();
  await page.keyboard.press('Enter');
  const atlas = menu.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.getByRole('heading', { name: '学習ロードマップ' })).toBeVisible();
  await atlas.getByRole('button', { name: 'もどる', exact: true }).press('Enter');
  await expect(learning.locator('.nq-learning-entry')).toBeVisible();
  await learning.getByRole('button', { name: /もどる/ }).click();
  await expect(menu.getByRole('button', { name: 'がくしゅう' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const selectedDexEntry = menu.locator('[data-menu-entry].nq-focus');
  await expect(selectedDexEntry).toBeFocused();
  await expect(selectedDexEntry).toHaveAttribute('aria-current', 'true');
  await expect(menu.getByRole('button', { name: 'おたから', exact: true })).toHaveCount(0);
  await expect(menu.locator('.nq-dex-grid')).toBeVisible();
  const regions = menu.locator('.nq-dex-region summary');
  await expect(regions).toBeVisible();
  await regions.focus();
  await page.keyboard.press('Enter');
  await expect(menu.locator('.nq-dex-region-options')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(regions).toBeFocused();
  await selectedDexEntry.focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu.locator('[data-menu-entry].nq-focus')).toBeFocused();
  await page.screenshot({ path: '/tmp/nihonquest-roadmap-960x540.png' });

  await page.keyboard.press('Escape');
  await expect(menu.getByRole('button', { name: 'ずかん' })).toBeFocused();
  await page.getByRole('button', { name: 'せってい', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'せってい' })
    .getByRole('button', { name: /ほごしゃ/ })
    .click();
  const parent = page.getByRole('dialog', { name: /ほごしゃ/ });
  await expect(parent).toBeVisible();
  await expect(parent).toHaveAttribute('aria-modal', 'true');
  const pin = parent.getByLabel('あんしょうばんごう');
  await expect(pin).toBeFocused();
  await expect(pin).toHaveAttribute('type', 'password');
  await page.screenshot({ path: '/tmp/nihonquest-parent-960x540.png' });

  await pin.fill('12');
  await parent.getByRole('button', { name: 'ひらく' }).click();
  await expect(parent.getByRole('alert')).toHaveText('あんしょうばんごうが ちがいます');
  await expect(parent.locator('.nq-parent-content')).toHaveCount(0);
  await pin.fill('１２３４５６');
  await parent.getByRole('button', { name: 'ひらく' }).click();
  await expect(parent.locator('.nq-parent-content')).toBeVisible();
  await expect(parent.getByRole('combobox', { name: /しゅつだい.*学年/ })).toBeFocused();
  expect(
    Number.parseFloat(
      await parent
        .locator('.nq-parent-card h3')
        .first()
        .evaluate((node) => getComputedStyle(node).fontSize),
    ),
  ).toBeGreaterThanOrEqual(16);
  await parent.getByRole('button', { name: 'JSONをひょうじ' }).click({ timeout: 5_000 });
  await expect(parent.getByRole('textbox', { name: /JSON/ })).toHaveValue(/"playSecondsByDate":/);
  for (const button of await parent.locator('.nq-parent-actions button').all()) {
    const buttonBox = await button.boundingBox();
    expect(buttonBox).not.toBeNull();
    expect(buttonBox!.height).toBeGreaterThanOrEqual(44);
  }

  await page.setViewportSize({ width: 640, height: 540 });
  await expect
    .poll(async () => {
      const box = await parent.boundingBox();
      return box ? box.x + box.width : Number.POSITIVE_INFINITY;
    })
    .toBeLessThanOrEqual(641);
  const parentBox = await parent.boundingBox();
  expect(parentBox).not.toBeNull();
  expect(parentBox!.x).toBeGreaterThanOrEqual(0);
  await page.screenshot({ path: '/tmp/nihonquest-parent-640x540.png' });

  await page.keyboard.press('Escape');
  await expect(parent).toHaveCount(0);
  const settings = page.getByRole('dialog', { name: 'せってい' });
  await expect(settings).toBeVisible();
  await settings.getByRole('button', { name: /もどる/ }).click();
  await expect(menu).toBeVisible();
});

test('バトル画面は狭い表示でもステージ内に収まる', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 640, height: 540 });
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=8');
  await expect(page.locator('.nq-battle')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.nq-box-text')).toContainText('リンゴロン', { timeout: 30_000 });
  const plates = page.locator('.orchard-plates');
  const enemyWindow = plates.getByRole('region', { name: 'リンゴロン' });
  await expect(enemyWindow).toBeVisible();
  await expect(enemyWindow.getByText('てき', { exact: true })).toHaveCount(0);
  await expect(enemyWindow.locator('.level')).toHaveText('Lv.8');
  const message = page.locator('.nq-box');
  const partyWindow = plates.getByRole('region', { name: 'ハル' });
  expect(
    Number.parseFloat(
      await enemyWindow.locator('.level').evaluate((node) => getComputedStyle(node).fontSize),
    ),
  ).toBeGreaterThanOrEqual(12);
  await expect(enemyWindow.getByRole('meter', { name: 'リンゴロン HP' })).toContainText('/');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 10_000 });
  const messageBox = await message.boundingBox();
  expect(messageBox).not.toBeNull();
  expect(messageBox!.x).toBeGreaterThanOrEqual(0);
  expect(messageBox!.x + messageBox!.width).toBeLessThanOrEqual(641);
  await message.click();
  await expect(partyWindow).toBeVisible();
  const enemyBox = await enemyWindow.boundingBox();
  const partyBox = await partyWindow.boundingBox();
  expect(enemyBox).not.toBeNull();
  expect(partyBox).not.toBeNull();
  // 3Dではカメラにより高さが変わる。左の味方と右の敵の表示が重ならないこと。
  expect(partyBox!.x + partyBox!.width).toBeLessThanOrEqual(enemyBox!.x);
  for (const plate of [enemyWindow, partyWindow]) {
    await expect(plate).toBeInViewport({ ratio: 1 });
    await expect(plate.getByRole('meter')).toContainText('/');
    for (const label of [plate.locator('strong'), plate.locator('.level'), plate.getByRole('meter')]) {
      await expect(label).toBeVisible();
      await expect(label).toHaveCSS('font-family', /sans-serif/);
      expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
  }
  await expect(page.locator('.nq-box-speak')).toHaveCount(0);
  await expect(page.locator('.nq-sound')).toHaveCount(0);
  const commands = page.locator('.nq-cmdwin [data-cmd]');
  await expect(commands).toHaveCount(4);
  for (const command of await commands.all()) {
    const commandBox = await command.boundingBox();
    expect(commandBox).not.toBeNull();
    // 戦闘画面は960×540のゲーム座標を画面へ拡縮しているため、CSS上の
    // 最小高ではなく実際に押せる表示領域が存在することを確認する。
    expect(commandBox!.height).toBeGreaterThan(0);
  }
  await expect(page.locator('[data-cmd="attack"]')).toHaveCount(0);
  const battleBox = await page.locator('.nq-battle').boundingBox();
  expect(battleBox).not.toBeNull();
  expect(battleBox!.x).toBeGreaterThanOrEqual(0);
  expect(battleBox!.x + battleBox!.width).toBeLessThanOrEqual(641);
  await page.screenshot({ path: '/tmp/nihonquest-battle-640x540.png' });
});
