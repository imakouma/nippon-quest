import { Box3, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { buildBuildings } from './buildings';
import { makeTreasure } from './dungeon/treasure';
import { createField } from './fieldModel';
import { buildLandmarks } from './landmarks';
import { isInset, regionIds } from './regions';
import { buildFieldRiver } from './river';
import { buildVegetation, Scenery } from './scenery';

test.each(regionIds.filter(isInset))('%s の名所・海岸と開閉する宝箱の空間は島の原図に従う', (id) => {
  const source = createField(id);
  const { fieldWidth, fieldHeight, tileSize, height } = source;
  const { bounds } = buildLandmarks(new Scenery(), new Scenery(), source);
  expect(bounds).toHaveLength(source.landmarks.length);
  const sea = buildFieldRiver(source).group.children[0]!;
  expect(sea.position.x).toBe((fieldWidth - 1) / 2);
  expect(sea.position.z).toBe((fieldHeight - 1) / 2);

  const boxes = source.objects.filter((o) => o.type === 'chest' || o.type === 'specialty');
  const staticParts = new Scenery();
  const spaces = buildBuildings(staticParts, { ...source, objects: boxes });
  expect(staticParts.bounds().isEmpty()).toBe(true);
  expect(spaces).toHaveLength(boxes.length);
  const chest = makeTreasure();
  for (const object of boxes) {
    const x = object.x / tileSize;
    const z = object.y / tileSize;
    const base = new Vector3(x, height(x, z), z);
    chest.root.position.copy(base);
    for (const open of [false, true]) {
      chest.setOpen(open);
      const model = new Box3().setFromObject(chest.root);
      expect(
        spaces.some((space) => space.containsBox(model)),
        object.name,
      ).toBe(true);
    }
  }
});

test('海だけのマスには別の県の木が現れない', () => {
  const source = createField('hyogo-enclave');
  const plants = buildVegetation(new Set(), [], { ...source, background: [3] });
  expect(plants.children).toHaveLength(0);
});

test.each(regionIds.filter(isInset))('%s の帰港と島間航路の船が隣の陸に乗り上げない', (id) => {
  const source = createField(id);
  const docks = source.objects.filter((object) => object.type === 'transition');
  expect(docks.length).toBeGreaterThan(0);
  for (const dock of docks) {
    const scenery = new Scenery();
    buildBuildings(scenery, { ...source, objects: [dock] });
    const x = dock.x / source.tileSize;
    const z = dock.y / source.tileSize;
    const sea: Box3[] = [];
    const land: Box3[] = [];
    for (let col = x - 2; col <= x + 2; col++) {
      for (let row = z - 2; row <= z + 2; row++) {
        if (col === x && row === z) continue;
        const cells = source.tileAt(col, row) === 3 ? sea : land;
        cells.push(new Box3(new Vector3(col - 0.5, -1, row - 0.5), new Vector3(col + 0.5, 5, row + 0.5)));
      }
    }
    expect(scenery.intersects(land), dock.name).toBe(false);
    expect(scenery.intersects(sea), dock.name).toBe(true);
  }
});
