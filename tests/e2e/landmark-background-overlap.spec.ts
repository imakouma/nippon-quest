import { expect, test } from '@playwright/test';
import type { InstancedMesh } from 'three';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { createNewGame } from '../../src/core/state/newGame';
import { fieldLandmarks, type LandmarkCanvas } from './fieldLandmarks';
import { seedFirstSaveSlot } from './newGame';

test('安藤醸造の3Dモデルに周囲の岩壁や木が入り込まない', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const viewport = page.viewportSize();
  if (testInfo.project.use.isMobile && viewport) {
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
  }
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.currentArea = 'akita';
  state.progress.currentMap = 'akita-field';
  state.progress.position = { x: 624, y: 928 };
  state.progress.counters['story.prologue'] = 1;
  state.progress.areaSigns.push('aomori', 'iwate', 'miyagi');
  state.progress.counters[interPrefectureArrivalKey('akita')] = 1;
  state.progress.counters['visit:akita-field'] = 1;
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
  await expect(canvas).toHaveAttribute('data-player-tile', '39,58', { timeout: 90_000 });
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  const landmarks = await fieldLandmarks(page, 'akita');
  const index = landmarks.findIndex((o) => o.name === 'akita-ando-brewery');
  expect(index).toBeGreaterThanOrEqual(0);
  const overlap = await page.locator('#akita-field-3d').evaluate((element, index) => {
    const { landmarkBounds, fieldVegetation } = element as LandmarkCanvas;
    const building = landmarkBounds[index]!;
    const nearby = building.clone().expandByScalar(4);
    const part = building.clone();
    const matrix = fieldVegetation.matrix.clone();
    let neighbors = 0;
    for (const child of fieldVegetation.children) {
      const mesh = child as InstancedMesh;
      if (!mesh.isInstancedMesh || !mesh.visible) continue;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        part.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        if (building.intersectsBox(part)) return true;
        if (nearby.intersectsBox(part)) neighbors++;
      }
    }
    return neighbors ? false : null;
  }, index);
  expect(overlap).toBe(false);
  await page.screenshot({ path: testInfo.outputPath('akita-ando-brewery.png') });
});
