import { Box3, Vector3 } from 'three';
import { expect, test, vi } from 'vitest';
import { buildAppleTown } from '../../experiments/aomori-3d/appleTown';
import { Scenery } from '../../experiments/aomori-3d/scenery';

// Ground textures use a browser canvas. Keep the real map, models and instancing.
vi.mock(import('../../experiments/aomori-3d/appleTownGround'), async (original) => ({
  ...(await original()),
  buildTownGround: vi.fn(),
}));

test('りんごの町で屋台・ベンチ・花壇は透かさず、建物の裏では主人公を見せる', () => {
  const landscape = new Scenery();
  const fixtures = new Scenery();
  buildAppleTown(landscape, fixtures);
  const samples = {
    counter: new Vector3(20, 0.25, 14),
    support: new Vector3(20.37, 0.64, 14.21),
    canopy: new Vector3(20, 1.23, 14),
    bench: new Vector3(22, 0.344, 13.103),
    flower: new Vector3(21, 0.442, 11.085),
  };
  for (const [name, center] of Object.entries(samples)) {
    const sample = new Box3().setFromCenterAndSize(center, new Vector3(0.05, 0.05, 0.05));
    expect(fixtures.intersects([sample]), name).toBe(true);
    expect(landscape.intersects([sample]), name).toBe(false);
  }
  const building = new Box3(new Vector3(12, 1, 15), new Vector3(14, 3, 17));
  expect(landscape.intersects([building])).toBe(true);
  expect(fixtures.intersects([building])).toBe(false);
});
