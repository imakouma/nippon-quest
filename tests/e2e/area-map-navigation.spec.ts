import { devices, expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { completeNewGameSetup, seedFirstSaveSlot } from './newGame';

test('歩行中も県名付きミニマップが残り、県マップを拡大してドラッグ移動できる', async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'ちず');

  const miniMap = page.getByRole('button', { name: '青森県の ちずを ひらく', exact: true });
  await expect(miniMap).toBeVisible({ timeout: 40_000 });
  await expect(miniMap).toHaveAttribute('aria-keyshortcuts', 'M Z');
  await expect(page.getByRole('button', { name: 'メニュー' })).toHaveAttribute('aria-keyshortcuts', 'I Z');
  await expect(miniMap.locator('.nq-mini-prefecture')).toHaveText('青森県');
  await expect(miniMap.locator('.nq-mini-prefecture')).toHaveCSS('top', '0px');
  await expect(miniMap.locator('.nq-mini-prefecture')).toHaveCSS('left', '0px');
  await expect(miniMap).toHaveCSS('width', '168px');
  await expect(miniMap).toHaveCSS('height', '140px');
  await expect(page.locator('.nq-fhud-loc')).toHaveCount(0);
  await expect(page.locator('.nq-fhud-row')).toHaveCount(0);
  await expect(page.locator('.nq-fhud-stamp')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'かいはつしゃ' })).toBeVisible();
  const skip = page.getByRole('button', { name: 'スキップ', exact: true });
  if (await skip.isVisible()) await skip.click();
  for (let i = 0; i < 24 && (await page.locator('.nq-dlg').count()); i++) {
    await page.locator('.nq-dlg').click();
    await page.waitForTimeout(40);
  }
  await expect(page.locator('.nq-dlg')).toHaveCount(0);

  const scans = await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      colLayer: Phaser.Tilemaps.TilemapLayer;
      whereAmI(): { at?: [number, number] } | null;
      visitedAreas(): Set<string>;
      worldMapRegions(): unknown[];
      regionMiniView(): { hero: [number, number] | null } | null;
    };
    const layer = scene.colLayer;
    const original = layer.forEachTile;
    const originalVisitedAreas = scene.visitedAreas;
    let calls = 0;
    let visitScans = 0;
    scene.visitedAreas = () => {
      visitScans += 1;
      return originalVisitedAreas.call(scene);
    };
    layer.forEachTile = (...args) => {
      calls += 1;
      return original.apply(layer, args);
    };
    try {
      const marker = scene.regionMiniView()?.hero;
      const miniMapCalls = calls;
      const miniMapVisitScans = visitScans;
      const fallback = scene.whereAmI()?.at;
      scene.worldMapRegions();
      return {
        hasMarker: !!marker,
        hasFallback: !!fallback,
        miniMapCalls,
        fallbackCalls: calls - miniMapCalls,
        miniMapVisitScans,
        worldMapVisitScans: visitScans - miniMapVisitScans,
      };
    } finally {
      layer.forEachTile = original;
      scene.visitedAreas = originalVisitedAreas;
    }
  });
  expect(scans).toEqual({
    hasMarker: true,
    hasFallback: true,
    miniMapCalls: 0,
    fallbackCalls: 1,
    miniMapVisitScans: 0,
    worldMapVisitScans: 1,
  });

  const player = page.locator('canvas[data-player-tile]');
  const tileBeforeWalking = await player.getAttribute('data-player-tile');
  await page.keyboard.down('ArrowRight');
  try {
    await expect(miniMap).toBeVisible();
    await expect(miniMap.locator('.nq-mini-prefecture')).toHaveText('青森県');
    await expect.poll(() => player.getAttribute('data-player-tile')).not.toBe(tileBeforeWalking);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await page.waitForFunction(
    () => !(window.__nq.scene.getScene('Overworld') as unknown as { moving: boolean }).moving,
  );
  const surroundingPixels = await page
    .locator('.nq-mini-map > canvas:not(.nq-mini-detail)')
    .evaluate((canvas) => {
      const context = (canvas as HTMLCanvasElement).getContext('2d');
      return context
        ? context
            .getImageData(0, 0, context.canvas.width, context.canvas.height)
            .data.some((v, i) => i % 4 === 3 && v > 0)
        : false;
    });
  expect(surroundingPixels).toBe(true);

  const mapView = page.locator('.nq-amap-view');
  await page.keyboard.down('m');
  try {
    await expect(mapView).toBeVisible();
    await page.keyboard.down('m');
    await expect(mapView).toBeVisible();
  } finally {
    await page.keyboard.up('m');
  }
  await page.keyboard.down('m');
  try {
    await expect(mapView).toBeHidden();
    await page.keyboard.down('m');
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))));
    await expect(mapView).toBeHidden();
  } finally {
    await page.keyboard.up('m');
  }

  const menu = page.getByRole('button', { name: 'メニュー', exact: true });
  await menu.focus();
  await page.keyboard.press('z');
  await expect(page.getByRole('dialog', { name: 'メニュー' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'メニュー' })).toBeHidden();
  await miniMap.focus();
  await page.keyboard.press('z');
  const mapCanvas = page.locator('.nq-amap-view .nq-wmap-canvas');
  const areaMapDialog = page.getByRole('dialog');
  await expect(mapView).toBeVisible();
  await expect(areaMapDialog).toBeVisible();
  await expect(areaMapDialog.getByText(/まだ ワープできる ばしょが ない/)).toBeVisible();
  await expect(areaMapDialog.getByRole('button', { name: 'ワープ先を さがそう' })).toHaveCount(0);
  const unavailableWarp = areaMapDialog.locator('.nq-wmap-next');
  await expect(unavailableWarp).toContainText('ワープ先');
  await expect(unavailableWarp.locator('ruby')).toHaveCount(1);
  await expect(unavailableWarp).not.toContainText('[');
  await expect(areaMapDialog.getByRole('button', { name: 'にほんちず' })).toBeFocused();
  await expect(areaMapDialog.locator('.nq-amap-tools')).toHaveCount(0);
  await expect(areaMapDialog.locator('.nq-amap-zoom-value')).toHaveCount(0);
  await expect(areaMapDialog.locator('.nq-amap-reset')).toHaveCount(0);
  await expect(areaMapDialog.getByRole('button', { name: /ちずを (おおきく|ちいさく)する/ })).toHaveCount(0);

  const terrain = areaMapDialog.locator('.nq-amap-terrain');
  const heroMarker = areaMapDialog.locator('.nq-wmap-hero img');
  const mapMarkers = areaMapDialog.locator('.nq-amap-pin');
  await expect(heroMarker).toBeVisible();
  await expect(mapMarkers.first()).toBeVisible();
  await expect
    .poll(() =>
      heroMarker.evaluate((image) => ({
        width: (image as HTMLImageElement).naturalWidth,
        height: (image as HTMLImageElement).naturalHeight,
      })),
    )
    .toEqual({ width: 192, height: 224 });
  const heroOverviewBox = await heroMarker.boundingBox();
  expect(heroOverviewBox).not.toBeNull();
  const markerOverviewBoxes = await mapMarkers.evaluateAll((markers) =>
    markers.map((marker) => {
      const box = marker.getBoundingClientRect();
      return { width: box.width, height: box.height };
    }),
  );
  expect(markerOverviewBoxes.length).toBeGreaterThan(0);
  const overviewResolution = await terrain.evaluate((canvas) => (canvas as HTMLCanvasElement).width);
  await expect(terrain).toHaveAttribute('data-detail-scale', '4');
  await expect(terrain).toHaveCSS('image-rendering', 'auto');
  expect(overviewResolution).toBeGreaterThanOrEqual((await terrain.boundingBox())!.width);

  const box = await mapView.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -100);
  await page.keyboard.up('Control');
  await expect(mapCanvas).toHaveCSS('transform', /matrix\(1\.5, 0, 0, 1\.5,/);
  await expect(terrain).toHaveAttribute('data-detail-scale', '8');
  await expect
    .poll(() => terrain.evaluate((canvas) => (canvas as HTMLCanvasElement).width))
    .toBe(overviewResolution * 2);
  await expect
    .poll(() => heroMarker.evaluate((image) => image.getBoundingClientRect().width))
    .toBeCloseTo(heroOverviewBox!.width, 1);
  await expect
    .poll(() => heroMarker.evaluate((image) => image.getBoundingClientRect().height))
    .toBeCloseTo(heroOverviewBox!.height, 1);
  await expect
    .poll(async () => {
      const zoomedBoxes = await mapMarkers.evaluateAll((markers) =>
        markers.map((marker) => {
          const box = marker.getBoundingClientRect();
          return { width: box.width, height: box.height };
        }),
      );
      return zoomedBoxes.every((box, index) => {
        const overview = markerOverviewBoxes[index];
        return (
          overview &&
          Math.abs(box.width - overview.width) < 0.25 &&
          Math.abs(box.height - overview.height) < 0.25
        );
      });
    })
    .toBe(true);

  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 60, box!.y + box!.height / 2 + 40, { steps: 5 });
  await page.mouse.up();
  await expect(mapCanvas).not.toHaveCSS('transform', /matrix\(1\.5, 0, 0, 1\.5, 0, 0\)/);

  await page.keyboard.down('Control');
  await page.mouse.wheel(0, 100);
  await page.keyboard.up('Control');
  await expect(mapCanvas).toHaveCSS('transform', /matrix\(1, 0, 0, 1, 0, 0\)/);

  // 県のしるしがそろうまでは、地方ボスの存在・名前・城を先に見せない。
  await page.getByRole('button', { name: 'にほんちず' }).click();
  await expect(page.locator('.nq-wmap-island-boss')).toHaveCount(0);
  await expect(page.locator('.nq-wmap-castle')).toHaveCount(0);
  const selectedJapanRegion = page.locator('.nq-japan-region-list .nq-focus');
  await expect(selectedJapanRegion).toBeFocused();
  await expect(selectedJapanRegion).toHaveAttribute('aria-pressed', 'true');
  const highlight = () =>
    page.locator('.nq-japan-highlight').evaluate((canvas: HTMLCanvasElement) => {
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
      let hash = 2166136261;
      let colored = 0;
      for (let i = 0; i < pixels.length; i++) {
        hash = Math.imul(hash ^ pixels[i]!, 16777619);
        if (i % 4 === 3 && pixels[i]) colored++;
      }
      return { hash, colored };
    });
  const initialHighlight = await highlight();
  expect(initialHighlight.colored).toBeGreaterThan(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.nq-japan-region-list .nq-focus')).toBeFocused();
  const nextHighlight = await highlight();
  expect(nextHighlight.colored).toBeGreaterThan(0);
  expect(nextHighlight.hash).not.toBe(initialHighlight.hash);
  await page.screenshot({ path: testInfo.outputPath('locked-island-boss-hidden.png'), fullPage: true });

  await page.keyboard.press('ArrowLeft');
  await expect(selectedJapanRegion).toBeFocused();
  await page.keyboard.press('z');
  const returnToJapan = page.locator('.nq-wmap-national-back');
  await expect(returnToJapan).toBeFocused();
  const regionalMarker = page.locator('.nq-wmap-view .nq-wmap-hero');
  await expect(regionalMarker).toBeVisible();
  const markerPosition = await regionalMarker.getAttribute('style');
  await page.keyboard.press('ArrowDown');
  await expect(regionalMarker).toHaveAttribute('style', markerPosition!);
  await page.keyboard.press('ArrowUp');
  await expect(regionalMarker).toHaveAttribute('style', markerPosition!);
  await returnToJapan.focus();
  const beforeReturn = await player.getAttribute('data-player-tile');
  await page.keyboard.down('z');
  await expect(selectedJapanRegion).toBeFocused();
  await page.keyboard.down('z');
  await expect(selectedJapanRegion).toBeFocused();
  await page.keyboard.up('z');
  await expect(player).toHaveAttribute('data-player-tile', beforeReturn!);
  await page.getByRole('button', { name: /この ちほうを くわしく みる/ }).click();
  await expect(page.getByRole('button', { name: 'まえの ちほう' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'つぎの ちほう' })).toBeVisible();
  await page.getByRole('button', { name: 'つぎの ちほう' }).click();
  await page.getByRole('button', { name: /ぜんこく/ }).click();
  await expect(page.locator('.nq-japan-region-list [aria-pressed="true"]')).toContainText('北海道');
  await expect(selectedJapanRegion).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('dialog').getByRole('button', { name: /とじる/ })).toBeFocused();
  await page.keyboard.press('z');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(miniMap).toBeFocused();
  await page.evaluate(() => {
    const registry = window.__nq.registry;
    const game = registry.get('game');
    registry.set('game', {
      ...game,
      progress: {
        ...game.progress,
        counters: { ...game.progress.counters, 'visit:aomori-secret': 1 },
      },
    });
  });
  await miniMap.click();
  await expect(
    areaMapDialog.getByRole('button', { name: /(?:弘前城|ひろさきじょう).*(?:天守|てんしゅ)/ }),
  ).toBeVisible();
});

test('鳥取県の大きな地図で現在県だけを詳しく、周辺県を暗く表示する', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page, 'ちず');
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled({ timeout: 30_000 });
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
        state.progress.currentArea = 'tottori';
        state.progress.currentIsland = 'chugoku';
        state.progress.currentMap = 'tottori-field';
        state.progress.position = { x: 1328, y: 224 };
        state.progress.islandsCleared = [
          'tohoku',
          'hokkaido',
          'kanto',
          'hokuriku',
          'koshinetsu',
          'tokai',
          'kinki',
        ];
        state.progress.counters['visit:tottori-field'] = 1;
        state.progress.counters['story.chapter.chugoku'] = 1;
        for (const area of ['shimane', 'okayama', 'hiroshima', 'yamaguchi']) {
          state.progress.counters[`visit:${area}-field`] = 1;
        }
        store.put(state, 'save:1');
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  });
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1.*Lv/ }).click();

  const miniMap = page.getByRole('button', { name: '鳥取県の ちずを ひらく', exact: true });
  await expect(miniMap).toBeVisible({ timeout: 40_000 });
  await expect(miniMap.locator('.nq-mini-prefecture')).toHaveText('鳥取県');
  await miniMap.click();
  await expect(page.locator('.nq-amap-view')).toBeVisible();
  await expect(page.locator('.nq-amap-region-context')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('tottori-area-map.png'), fullPage: true });
});

for (const name of ['iPhone 13', 'Pixel 5'] as const) {
  test.describe(name, () => {
    const { viewport } = devices[name];
    test.use({ viewport: { width: viewport.height, height: viewport.width }, hasTouch: true });
    test('地方詳細で矢印の直後に決定すると新しく選んだ県へワープする', async ({ page }) => {
      await page.goto('/');
      const game = createNewGame({ name: 'ハル', grade: 1 });
      game.progress.position = { x: 656, y: 1392 };
      game.progress.areaSigns = ['aomori'];
      Object.assign(game.progress.counters, {
        'story.prologue': 1,
        'story.hero-identity': 1,
        'story.aomori.first-wild': 2,
        'visit:iwate-field': 1,
      });
      await seedFirstSaveSlot(page, game);
      await page.getByRole('menuitem', { name: 'つづきから' }).tap();
      await page.getByRole('button', { name: /スロット 1/ }).tap();
      await page.getByRole('button', { name: '青森県の ちずを ひらく' }).tap();
      await page.getByRole('button', { name: 'にほんちず' }).tap();
      await page.getByRole('button', { name: /この ちほうを くわしく みる/ }).tap();
      const back = page.locator('.nq-wmap-national-back');
      await expect(back).toBeFocused();
      await back.evaluate((button) => {
        button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
      });
      await expect
        .poll(() => page.evaluate(() => window.__nq.registry.get('game').progress.currentMap))
        .toBe('iwate-field');
    });
    test('県地図の新しい行き先はタップで選択し、ワープは別に確定する', async ({ page }) => {
      test.setTimeout(90_000);
      await page.goto('/');
      const game = createNewGame({ name: 'ハル', grade: 1 });
      game.progress.position = { x: 656, y: 1392 };
      Object.assign(game.progress.counters, {
        'story.prologue': 1,
        'story.hero-identity': 1,
        'story.aomori.first-wild': 2,
        'visit:aomori-field': 1,
        'visit:aomori-town': 1,
        'visit:aomori-dungeon': 1,
      });
      game.progress.eventsDone.push(
        'tutorial.battle-basics',
        ...[
          'nebuta',
          'sannai',
          'tsugaru',
          'hirosaki',
          'shirakami',
          'towada',
          'oirase',
          'hachinohe',
          'osorezan',
          'oma',
        ].map((region) => `regionboss.aomori.${region}`),
      );
      await seedFirstSaveSlot(page, game);
      await page.getByRole('menuitem', { name: 'つづきから' }).tap();
      await page.getByRole('button', { name: /スロット 1/ }).tap();
      await page.getByRole('button', { name: '青森県の ちずを ひらく' }).tap();
      const rows = page.locator('.nq-amap-list button');
      await expect(rows).toHaveCount(2);
      const mapDialog = page.locator('.nq-amap-view');
      const pinch = await mapDialog.evaluate(async (map) => {
        const canvas = map.querySelector<HTMLElement>('.nq-wmap-canvas')!;
        const { x, y, width, height } = map.getBoundingClientRect();
        const expectedPanX = (10 * (map as HTMLElement).offsetWidth) / width;
        const capture = map.setPointerCapture;
        // Synthetic touch pointers do not have a browser capture target.
        map.setPointerCapture = () => {};
        const touch = (type: string, pointerId: number, offset: number) =>
          map.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerType: 'touch',
              pointerId,
              clientX: x + width / 2 + offset,
              clientY: y + height / 2,
            }),
          );
        const transform = async () => {
          await new Promise<void>((done) => requestAnimationFrame(() => done()));
          const matrix = new DOMMatrixReadOnly(canvas.style.transform);
          return { scale: matrix.a, x: matrix.e, y: matrix.f };
        };
        try {
          touch('pointerdown', 1, -10);
          touch('pointerdown', 2, 30);
          touch('pointermove', 2, 70);
          const before = await transform();
          touch('pointerdown', 3, 40);
          touch('pointerup', 1, -10);
          touch('pointermove', 2, 71);
          return { before, after: await transform(), expectedPanX };
        } finally {
          touch('pointerup', 2, 71);
          touch('pointerup', 3, 40);
          map.setPointerCapture = capture;
        }
      });
      expect(pinch.before.scale).toBeCloseTo(2);
      expect(pinch.before.x).toBeCloseTo(pinch.expectedPanX, 1);
      expect(Math.abs(pinch.after.scale - pinch.before.scale)).toBeLessThanOrEqual(0.11);
      expect(Math.abs(pinch.after.x - pinch.before.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(pinch.after.y - pinch.before.y)).toBeLessThanOrEqual(2);
      const close = page.getByRole('button', { name: /とじる/ });
      const progress = () =>
        page.evaluate(() => {
          const { currentMap, position } = window.__nq.registry.get('game').progress;
          return { currentMap, position };
        });
      const beforeClosing = await progress();
      await close.focus();
      await expect(close).toBeFocused();
      await page.keyboard.press('z');
      await expect(mapDialog).toBeHidden();
      expect(await progress()).toEqual(beforeClosing);
      await page.getByRole('button', { name: '青森県の ちずを ひらく' }).tap();
      await expect(rows.last()).toHaveAttribute('aria-pressed', 'false');
      if (name === 'iPhone 13') {
        await rows.last().evaluate(async (button) => {
          button.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'pen' }));
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        });
        await expect(rows.last()).toHaveAttribute('aria-pressed', 'false');
        await rows.last().evaluate((button: HTMLButtonElement) => button.click());
        await expect(rows.last()).toHaveAttribute('aria-pressed', 'true');
        expect(await progress()).toEqual(beforeClosing);
        await rows.first().tap();
        await expect(rows.last()).toHaveAttribute('aria-pressed', 'false');
        await rows.last().tap();
        await expect(rows.last()).toHaveAttribute('aria-pressed', 'true');
        await expect
          .poll(() => page.evaluate(() => window.__nq.registry.get('game').progress.currentMap))
          .toBe('aomori-field');
        await page.getByRole('button', { name: 'ワープする', exact: true }).tap();
      } else {
        await rows.first().focus();
        await rows.first().evaluate((button) => {
          for (const key of ['ArrowDown', 'z']) {
            button.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
          }
        });
      }
      await expect
        .poll(() => page.evaluate(() => window.__nq.registry.get('game').progress.currentMap))
        .toBe('aomori-dungeon');
    });
  });
}

test('町の県ミニマップは出入口を再検索せず、歩いても同じ場所を示す', async ({ page, hasTouch }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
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
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await page.getByRole('button', { name: 'スキップ' }).click();
  const canvas = page.locator('canvas[data-player-tile]');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  await expect(canvas).toHaveAttribute('data-player-tile', '25,35');

  const measure = () =>
    page.evaluate(() => {
      const field = window.__nq.scene.getScene('Overworld') as unknown as {
        baseMap: { objects: unknown[] };
        heroOnBase(): [number, number] | null;
      };
      const objects = field.baseMap.objects;
      const original = objects.find;
      let scans = 0;
      objects.find = (...args: Parameters<unknown[]['find']>) => {
        scans++;
        return original.apply(objects, args);
      };
      try {
        return { points: Array.from({ length: 6 }, () => field.heroOnBase()), scans };
      } finally {
        objects.find = original;
      }
    });
  const first = await measure();
  expect(first.points[0]).not.toBeNull();
  expect(first.scans).toBe(0);
  await page.keyboard.down('ArrowRight');
  try {
    await expect
      .poll(async () => {
        const [x, y] = ((await canvas.getAttribute('data-player-tile')) ?? '').split(',').map(Number);
        return x !== undefined && y === 35 && x > 25;
      })
      .toBe(true);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  expect(await measure()).toEqual(first);
  await page.waitForFunction(() => {
    const field = window.__nq.scene.getScene('Overworld') as unknown as { moving: boolean };
    return !field.moving;
  });
  const miniMap = page.getByRole('button', { name: '青森県の ちずを ひらく' });
  if (hasTouch) await miniMap.tap();
  else await miniMap.click();
  await expect(page.getByRole('dialog', { name: /青森県.*ちず/ })).toBeVisible();
});
