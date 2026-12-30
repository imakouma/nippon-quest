import { bridgeSites } from '../../experiments/aomori-3d/bridgeSites';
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

/** Compare the bounds of the models actually mounted with the bridge centres or original Tiled anchors. */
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
      centerZ: (min.z + max.z) / 2,
      solid: max.x > min.x && max.y > min.y && max.z > min.z,
    })),
  );
  expect(bounds).toHaveLength(landmarks.length);
  expect(new Set(landmarks.map(({ name }) => name)).size).toBe(landmarks.length);
  for (const [i, { name, x, y }] of landmarks.entries()) {
    expect(bounds[i]!.solid, name).toBe(true);
    const site = bridgeSites[name];
    expect(bounds[i]!.x, name).toBeCloseTo(site?.[0] ?? x / map.tilewidth - 0.5);
    if (site) expect(bounds[i]!.centerZ, name).toBeCloseTo(site[1]);
    else expect(bounds[i]!.z, name).toBeCloseTo(y / map.tilewidth - 0.5);
  }
  return landmarks;
}
