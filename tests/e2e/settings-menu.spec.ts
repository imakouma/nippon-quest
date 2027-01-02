import { expect, test, type CDPSession, type Page } from '@playwright/test';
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
  await expect(bgm).toBeFocused();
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
  expect(await contextLost.evaluate((lost) => lost())).toBe(false);
  await contextLost.dispose();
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

async function openFieldWithDirectionPad(page: Page, map = 'aomori-town', tile: [number, number] = [25, 35]) {
  if (page.viewportSize()!.width > 915) await page.setViewportSize({ width: 844, height: 390 });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.settings.movementControl = 'dpad';
  game.progress.currentMap = map;
  game.progress.position = { x: tile[0] * 16, y: tile[1] * 16 };
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    [`visit:${map}`]: 1,
  });
  game.progress.eventsDone.push('tutorial.battle-basics');
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-player-tile', tile.join(','), { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-input-ready', 'true', { timeout: 30_000 });
  return canvas;
}

function rotateField(session: CDPSession, portrait: boolean) {
  return session.send('Emulation.setDeviceMetricsOverride', {
    width: portrait ? 390 : 844,
    height: portrait ? 844 : 390,
    deviceScaleFactor: 1,
    mobile: true,
    screenOrientation: {
      type: portrait ? 'portraitPrimary' : 'landscapePrimary',
      angle: portrait ? 0 : 90,
    },
  });
}

test('縦向き案内中に調べる・メニュー・県地図のキーを押しても、背後の操作を始めない', async ({ page }) => {
  test.setTimeout(60_000);
  await openFieldWithDirectionPad(page, 'aomori-field', [41, 86]);
  const inspect = page.getByRole('button', { name: 'しらべる', exact: true });
  await expect(inspect).toBeVisible();
  const session = await page.context().newCDPSession(page);
  const notice = page.locator('#nq-orientation-notice');
  const menu = page.getByRole('dialog', { name: 'メニュー' });
  const inspection = page.locator('.nq-dlg, .nq-cutin');
  try {
    await rotateField(session, true);
    await expect(notice).toBeVisible();
    await page.keyboard.press('i');
    await expect(menu).toHaveCount(0);
    await page.keyboard.press('m');
    await expect(page.locator('.nq-amap-view')).toHaveCount(0);
    await page.keyboard.down('z');
    await expect(inspection).toHaveCount(0);
    await rotateField(session, false);
    await page.keyboard.up('z');
    await expect(notice).toBeHidden();
    await expect(inspection).toHaveCount(0);
    await expect(inspect).toBeInViewport({ ratio: 0.98 });
    await inspect.tap();
    await expect(inspection.first()).toBeVisible();
  } finally {
    await session.detach();
  }
});

test('Mを同じフレームで押し直すと県地図が一度だけ閉じる', async ({ page }) => {
  test.setTimeout(60_000);
  await openFieldWithDirectionPad(page);
  const states = await page.evaluate(() => {
    const opened = () => !!document.querySelector('.nq-amap-view');
    const key = (type: 'keydown' | 'keyup', repeat = false) =>
      window.dispatchEvent(
        new KeyboardEvent(type, {
          key: 'm',
          code: 'KeyM',
          keyCode: 77,
          bubbles: true,
          cancelable: true,
          repeat,
        }),
      );
    key('keydown');
    const firstPress = opened();
    key('keyup');
    key('keydown');
    const secondPress = opened();
    key('keydown', true);
    const held = opened();
    key('keyup');
    return { firstPress, secondPress, held };
  });
  expect(states).toEqual({ firstPress: true, secondPress: false, held: false });
  await page.keyboard.press('m');
  await expect(page.locator('.nq-amap-view')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.nq-amap-view')).toHaveCount(0);
});

async function waitForLanding(page: Page) {
  await page.waitForFunction(() => {
    const field = window.__nq.scene.getScene('Overworld') as Phaser.Scene & { moving: boolean };
    return !field.moving;
  });
}

test('縦向き案内をまたいだ長押しは、新しく押すまで歩行を再開しない', async ({ page }) => {
  test.setTimeout(60_000);
  const canvas = await openFieldWithDirectionPad(page);
  const up = page.locator('.nq-fhud .nq-direction-pad-up');
  const touch = await page.context().newCDPSession(page);
  let held = false;
  const press = async () => {
    const box = (await up.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    expect(
      await up.evaluate((button, p) => button.contains(document.elementFromPoint(p.x, p.y)), point),
    ).toBe(true);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    held = true;
  };
  const lift = async () => {
    if (!held) return;
    held = false;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const notice = page.locator('#nq-orientation-notice');
  try {
    await rotateField(touch, false);
    await press();
    await expect(canvas).not.toHaveAttribute('data-player-tile', '25,35');
    await rotateField(touch, true);
    await expect(notice).toBeVisible();
    // Let the step already in progress land, then hold across several possible steps.
    await waitForLanding(page);
    const stopped = (await canvas.getAttribute('data-player-tile'))!;
    await page.waitForTimeout(650);
    expect(await canvas.getAttribute('data-player-tile')).toBe(stopped);
    await rotateField(touch, false);
    await expect(notice).toBeHidden();
    await page.waitForTimeout(500);
    expect(await canvas.getAttribute('data-player-tile')).toBe(stopped);
    await lift();
    await page.waitForFunction(() => {
      const field = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
        moving: boolean;
        waitRelease: boolean;
      };
      return !field.waitRelease && !field.moving;
    });
    await page.waitForTimeout(350);
    expect(await canvas.getAttribute('data-player-tile')).toBe(stopped);
    await press();
    await expect(canvas).not.toHaveAttribute('data-player-tile', stopped);
  } finally {
    await lift();
    await touch.detach();
  }
});

test('十字パッドをEnterとSpaceで起動すると一マスずつ移動する', async ({ page }) => {
  test.setTimeout(60_000);
  const canvas = await openFieldWithDirectionPad(page);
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
  await waitForLanding(page);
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
