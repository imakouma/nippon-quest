import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { completeNewGameSetup, seedFirstSaveSlot } from './newGame';

test.use({ hasTouch: true });

test('カードで変更した音量と移動操作の設定が保存される', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  const openSettings = async () => {
    await page.getByRole('button', { name: 'メニュー', exact: true }).click();
    const cards = page.getByRole('dialog', { name: 'メニュー' }).locator('.nq-menu-card');
    await expect(cards).toHaveCount(6);
    const boxes = await Promise.all((await cards.all()).map((card) => card.boundingBox()));
    expect(boxes.every(Boolean)).toBe(true);
    for (let i = 1; i < boxes.length; i += 1) {
      expect(boxes[i]!.x).toBe(boxes[0]!.x);
      expect(boxes[i]!.y).toBeGreaterThan(boxes[i - 1]!.y);
    }
    await cards.nth(3).hover();
    await expect(cards.nth(3)).toBeFocused();
    const selected = await cards.nth(3).evaluate((card) => getComputedStyle(card).backgroundImage);
    await expect(cards.nth(2)).not.toHaveCSS('background-image', selected);
    await expect(cards.filter({ hasText: 'がくしゅう' })).toHaveCSS('color', 'rgb(255, 255, 255)');
    // マウスをもちものに残したままキーで移動しても、選択中の1枚だけを強調する。
    await page.keyboard.press('ArrowUp');
    await expect(cards.nth(2)).toBeFocused();
    await expect(cards.nth(2)).toHaveCSS('background-image', selected);
    await expect(cards.nth(3)).not.toHaveCSS('background-image', selected);
    await expect(cards.nth(3)).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(cards.nth(3)).toHaveCSS('outline-style', 'none');
    await expect(page.locator('.nq-menu-card.nq-focus')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await expect(cards.nth(3)).toBeFocused();
    const footer = page.locator('.nq-menu-footer');
    const gear = footer.getByRole('button', { name: 'せってい', exact: true });
    await expect(gear).toHaveText('⚙');
    await expect(footer.getByRole('button', { name: /ほごしゃ/ })).toHaveCount(0);
    await gear.click();
    await expect(
      page.getByRole('dialog', { name: 'せってい' }).getByRole('button', { name: /ほごしゃ/ }),
    ).toBeVisible();
  };
  await openSettings();
  const settings = page.getByRole('dialog', { name: 'せってい' });
  const openCard = (name: string) => settings.getByRole('button', { name, exact: true }).click();
  const back = () =>
    settings
      .getByRole('button', { name: /もどる/ })
      .first()
      .click();
  await openCard('おと');
  const bgm = settings.getByRole('slider', { name: /BGM/ });
  await bgm.fill('0.3');
  await bgm.press('ArrowRight');
  await expect(bgm).toHaveValue('0.35');
  await bgm.press('ArrowLeft');
  await expect(bgm).toHaveValue('0.3');
  await settings.getByRole('slider', { name: /こうかおん/ }).fill('0.4');
  await bgm.focus();
  await page.keyboard.down('Escape');
  const soundCard = settings.getByRole('button', { name: 'おと', exact: true });
  await expect(soundCard).toBeFocused();
  await page.keyboard.down('Escape');
  await page.keyboard.up('Escape');
  await expect(soundCard).toBeFocused();
  await page.keyboard.press('z');
  await expect(bgm).toHaveValue('0.3');
  const backButton = settings.locator('.nq-settings-back');
  await expect(backButton).toBeFocused();
  await page.keyboard.down('z');
  await expect(soundCard).toBeFocused();
  await page.keyboard.down('z');
  await page.keyboard.up('z');
  await expect(soundCard).toBeFocused();
  await openCard('そうさ');
  const preview = settings.locator('.nq-settings-preview');
  const town = preview.locator('canvas[data-practice-tile]');
  await expect(town).toBeVisible({ timeout: 30_000 });
  const contextLost = await town.evaluateHandle((canvas) => {
    let lost = false;
    canvas.addEventListener('webglcontextlost', () => (lost = true), { once: true });
    return () => lost;
  });
  await settings.getByRole('button', { name: 'じゅうじキー' }).click();
  await expect(settings.getByRole('button', { name: 'じゅうじキー' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  const sliders = settings.getByRole('slider');
  const initialX = await sliders.nth(0).inputValue();
  const initialY = await sliders.nth(1).inputValue();
  const point = { x: 25, y: 25 };
  await preview.click({ button: 'right', position: point });
  await expect(sliders.nth(0)).toHaveValue(initialX);
  await expect(sliders.nth(1)).toHaveValue(initialY);
  await preview.click({ position: point });
  expect(await contextLost.evaluate((lost) => lost())).toBe(false);
  await contextLost.dispose();
  await expect(sliders.nth(0)).not.toHaveValue(initialX);
  await expect(sliders.nth(1)).not.toHaveValue(initialY);
  const mouseX = await sliders.nth(0).inputValue();
  await preview.tap({ position: { x: 45, y: 30 } });
  await expect(sliders.nth(0)).not.toHaveValue(mouseX);
  const previewBounds = (await preview.boundingBox())!;
  const dragX = previewBounds.x + previewBounds.width * 0.5;
  const dragY = previewBounds.y + previewBounds.height * 0.5;
  await page.mouse.move(dragX, dragY);
  await page.mouse.down();
  try {
    await expect(sliders.nth(0)).toHaveValue('50');
    const gameAfterPlacement = await page.evaluateHandle(() => window.__nq.registry.get('game'));
    const moveCount = await preview.evaluateHandle((element) => {
      let count = 0;
      const record = () => count++;
      element.addEventListener('pointermove', record);
      return () => {
        element.removeEventListener('pointermove', record);
        return count;
      };
    });
    await page.mouse.move(dragX + 0.25, dragY, { steps: 4 });
    expect(await moveCount.evaluate((stop) => stop())).toBeGreaterThan(0);
    await moveCount.dispose();
    expect(await gameAfterPlacement.evaluate((game) => game === window.__nq.registry.get('game'))).toBe(true);
    await page.mouse.move(dragX + previewBounds.width * 0.1, dragY);
    await expect(sliders.nth(0)).toHaveValue('60');
    expect(await gameAfterPlacement.evaluate((game) => game === window.__nq.registry.get('game'))).toBe(
      false,
    );
    await gameAfterPlacement.dispose();
    const tryWalking = settings.getByRole('button', { name: /ためす/ });
    await tryWalking.evaluate((button: HTMLButtonElement) => button.click());
    await expect(settings.getByRole('button', { name: /きめる/ })).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(dragX + previewBounds.width * 0.2, dragY);
    await expect(sliders.nth(0)).toHaveValue('60');
  } finally {
    await page.mouse.up();
  }
  const bounds = await town.boundingBox();
  expect(bounds!.width / bounds!.height).toBeCloseTo(16 / 9, 2);
  const down = settings.getByRole('button', { name: 'した', exact: true });
  await down.hover();
  // WebGL は描画後のバッファを保持しないので、画面上の描画と移動したマスを確認する。
  const beforeWalking = await town.screenshot();
  await expect(town).toHaveAttribute('data-practice-tile', '25,35');
  await page.mouse.down();
  try {
    await expect
      .poll(async () => Number((await town.getAttribute('data-practice-tile'))?.split(',')[1]))
      .toBeGreaterThan(35);
  } finally {
    await page.mouse.up();
  }
  expect((await town.screenshot()).equals(beforeWalking)).toBe(false);
  await settings.getByRole('button', { name: /きめる/ }).click();
  await preview.tap({ position: { x: 25, y: 25 } });
  await expect(sliders.nth(0)).not.toHaveValue('60');
  await sliders.nth(0).fill('68');
  await sliders.nth(1).fill('70');
  await sliders.nth(2).fill('150');
  await sliders.nth(3).fill('2');
  await expect(settings.locator('.nq-direction-pad')).toHaveCSS('opacity', '0.02');
  await settings.getByRole('combobox').selectOption('wasd');
  await back();
  await settings.getByRole('button', { name: 'もどる' }).click();
  await page
    .getByRole('dialog', { name: 'メニュー' })
    .getByRole('button', { name: /とじる/ })
    .click();
  const fieldPad = page.locator('.nq-fhud .nq-direction-pad');
  await expect(fieldPad).toHaveCSS('opacity', '0.02');
  await expect(fieldPad).toBeVisible();
  await expect(fieldPad).toHaveCSS('width', '216px');
  await page.waitForTimeout(1500);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 30_000,
  });
  await expect(page.getByRole('button', { name: 'メニュー', exact: true })).toBeVisible({ timeout: 30_000 });
  await openSettings();
  await openCard('おと');
  await expect(settings.getByRole('slider', { name: /BGM/ })).toHaveValue('0.3');
  await expect(settings.getByRole('slider', { name: /こうかおん/ })).toHaveValue('0.4');
  await back();
  await openCard('そうさ');
  await expect(settings.getByRole('button', { name: 'じゅうじキー' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(sliders.nth(0)).toHaveValue('68');
  await expect(sliders.nth(1)).toHaveValue('70');
  await expect(sliders.nth(2)).toHaveValue('150');
  await expect(sliders.nth(3)).toHaveValue('2');
  await expect(settings.getByRole('combobox')).toHaveValue('wasd');
});

test('図鑑では戻るキーを押し直すまでメニューを閉じない', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.position = { x: 656, y: 1392 };
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
  });
  game.progress.eventsDone.push('tutorial.battle-basics');
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const menu = page.getByRole('dialog', { name: 'メニュー' });
  const home = menu.locator('.nq-menu-home');
  for (const key of ['x', 'Escape']) {
    await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
    await home.getByRole('button', { name: 'ずかん', exact: true }).tap();
    await expect(menu.locator('.nq-dex-grid')).toBeVisible();

    await page.keyboard.down(key);
    await expect(home).toBeVisible();
    await page.keyboard.down(key);
    await page.keyboard.up(key);
    await expect(home).toBeVisible();
    await page.keyboard.press(key);
    await expect(menu).toHaveCount(0);
  }
});

test('十字パッドをEnterとSpaceで起動すると一マスずつ移動する', async ({ page }) => {
  test.setTimeout(120_000);
  if (page.viewportSize()!.width > 915) await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.settings.movementControl = 'dpad';
  game.progress.currentMap = 'aomori-town';
  game.progress.position = { x: 400, y: 560 };
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'visit:aomori-town': 1,
  });
  game.progress.eventsDone.push('tutorial.battle-basics');
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'スキップ' }).tap();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-player-tile', '25,35');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  // Phaser can announce the tile before the 3D scene has unlocked actual movement.
  await expect(page.locator('#aomori-town-3d')).toHaveAttribute('data-field-tile', '25,35', {
    timeout: 30_000,
  });
  const pad = page.getByRole('group', { name: 'いどうの じゅうじキー' });
  await pad.getByRole('button', { name: 'みぎ' }).press('Enter');
  await expect(canvas).toHaveAttribute('data-player-tile', '26,35');
  await page.waitForTimeout(350);
  await expect(canvas).toHaveAttribute('data-player-tile', '26,35');
  await pad.getByRole('button', { name: 'ひだり' }).press('Space');
  await expect(canvas).toHaveAttribute('data-player-tile', '25,35');

  const right = (await pad.getByRole('button', { name: 'みぎ' }).boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  try {
    const point = { x: Math.round(right.x + right.width / 2), y: Math.round(right.y + right.height / 2) };
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await expect(canvas).not.toHaveAttribute('data-player-tile', '25,35');
  } finally {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
  }

  const playerX = async () => Number((await canvas.getAttribute('data-player-tile'))?.split(',')[0]);
  const xBeforeKey = await playerX();
  await page.keyboard.down('a');
  try {
    await expect.poll(playerX).toBeLessThan(xBeforeKey);
  } finally {
    await page.keyboard.up('a');
  }

  // マスの座標が更新されても、一歩を終えるまではメニューを開けない。
  await page.waitForFunction(() => {
    const field = window.__nq.scene.getScene('Overworld') as Phaser.Scene & { moving: boolean };
    return !field.moving;
  });
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page.getByRole('button', { name: 'せってい', exact: true }).tap();
  const settings = page.getByRole('dialog', { name: 'せってい' });
  await settings.getByRole('button', { name: 'そうさ', exact: true }).tap();
  const practice = settings.locator('.nq-settings-practice canvas').first();
  await expect(practice).toHaveAttribute('data-practice-tile', '25,35', { timeout: 30_000 });
  await expect(practice).toHaveAttribute('data-view', '0');
  const idleDraws = await practice.evaluate(async (node) => {
    const canvas = node as HTMLCanvasElement;
    const gl = canvas.getContext('webgl2')!;
    let draws = 0;
    const clear = gl.clear.bind(gl);
    gl.clear = (bits) => {
      draws++;
      clear(bits);
    };
    for (let frame = 0; frame < 60; frame++) {
      await new Promise<number>((done) => requestAnimationFrame(done));
    }
    gl.clear = clear;
    return draws;
  });
  expect(idleDraws).toBe(0);
  await settings.getByRole('button', { name: /ためす/ }).tap();
  const practicePad = settings.getByRole('group', { name: 'いどうの じゅうじキー' });
  await practicePad.getByRole('button', { name: 'みぎ' }).press('Enter');
  await expect(practice).toHaveAttribute('data-practice-tile', '26,35');
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  await expect(practice).toHaveAttribute('data-practice-tile', '26,35');
  await practicePad.getByRole('button', { name: 'ひだり' }).press('Space');
  await expect(practice).toHaveAttribute('data-practice-tile', '25,35');
});
