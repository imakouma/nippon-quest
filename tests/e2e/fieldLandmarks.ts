import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import type { Box3, Group } from 'three';

export interface LandmarkCanvas extends HTMLCanvasElement {
  landmarkBounds: Box3[];
  fieldVegetation: Group;
}

interface Landmark {
  name: string;
  x: number;
  y: number;
  visible?: boolean;
}

/** Compare the bounds of the models actually mounted with the original Tiled anchors. */
export async function fieldLandmarks(page: Page, area: string) {
  const view = page.locator(`#${area}-field-3d`);
  await expect(view).toHaveAttribute('data-field-tile', /\d+,\d+/, { timeout: 60_000 });
  await expect(view).toBeVisible();
  const map: { tilewidth: number; layers: { name: string; objects: Landmark[] }[] } = JSON.parse(
    readFileSync(new URL(`../../maps/${area}-field.json`, import.meta.url), 'utf8'),
  );
  const landmarks = map.layers
    .find((layer) => layer.name === 'real-world-landmarks')!
    .objects.filter((o) => o.visible !== false);
  const bounds = await view.evaluate((element) =>
    (element as LandmarkCanvas).landmarkBounds.map(({ min, max }) => ({
      x: (min.x + max.x) / 2,
      z: max.z,
      solid: max.x > min.x && max.y > min.y && max.z > min.z,
    })),
  );
  expect(bounds).toHaveLength(landmarks.length);
  expect(new Set(landmarks.map(({ name }) => name)).size).toBe(landmarks.length);
  for (const [i, { name, x, y }] of landmarks.entries()) {
    expect(bounds[i]!.solid, name).toBe(true);
    expect(bounds[i]!.x, name).toBeCloseTo(x / map.tilewidth - 0.5);
    expect(bounds[i]!.z, name).toBeCloseTo(y / map.tilewidth - 0.5);
  }
  return landmarks;
}
