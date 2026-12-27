import { expect, test } from 'vitest';
import town from '../../maps/aomori-town.json';
import { townGroundGeometry, townRoad, shoreDistance } from '../../experiments/aomori-3d/appleTownGround';

const { width, height } = town;
const tiles = town.layers.find((layer) => layer.name === 'background')!.data!;

test('石畳は原図の通りと広場に沿い、南の出口から町外にも続く', () => {
  const mismatch = tiles.filter(
    (tile, i) => townRoad(i % width, Math.floor(i / width)) !== (tile === 5 || tile === 15),
  );
  expect(mismatch).toHaveLength(0);
  expect(townRoad(25, height + 2)).toBe(true);
  expect(townRoad(26, height + 2)).toBe(true);
  expect(townRoad(-1, 9)).toBe(false);
  expect(townRoad(width, 9)).toBe(false);
});

test('町の四辺と角を越えて地形が続き、北の海と西の川が歩ける陸に入り込まない', () => {
  const ground = townGroundGeometry();
  ground.computeBoundingBox();
  const { min, max } = ground.boundingBox!;
  expect(Math.min(-min.x, -min.z, max.x - width, max.z - height)).toBeGreaterThan(15);
  const positions = ground.getAttribute('position');
  let westRiver = false;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i),
      y = positions.getY(i);
    if (x >= 0 && x < width && z >= 2 && z < height && y !== 0)
      throw new Error(`unexpected slope in town at ${x},${z}`);
    if (x < 0 && z === 9 && y < -0.13) westRiver = true;
  }
  expect(westRiver).toBe(true);
  expect(tiles.every((id, i) => id !== 3 || shoreDistance(i % width, Math.floor(i / width)) < 0)).toBe(true);
  ground.dispose();
});
