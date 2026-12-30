import { readdirSync, readFileSync } from 'node:fs';
import { Mesh, Scene } from 'three';
import { expect, it } from 'vitest';
import { addFieldHero } from '../../experiments/aomori-3d/fieldHero';
import type { Item } from '../../src/core/content/schemas';
import { previewEquipment } from '../../src/scenes/battle/orchardPreview';
import { equipmentPreview, previewBattleUrl } from '../../src/scenes/battle/orchardSelection';
import { HARU_SAMPLE_OUTFIT } from '../../src/shared/haruEquipmentPreview';
import { equippedAppearance, putEquip, bagContext } from '../../src/core/progression/bag';
import { isEquip, unequip } from '../../src/core/progression/inventory';
import { createNewGame } from '../../src/core/state/newGame';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { customHero } from '../../src/rendering/orchardBattle/customHero';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';

const items = readdirSync('content/items')
  .filter((file) => file.endsWith('.json'))
  .map((file): Item => JSON.parse(readFileSync('content/items/' + file, 'utf8')))
  .filter(isEquip);

it('全64種類を部位ごとに着用でき、歩行後の頂点と頂点色が有効', () => {
  expect(items).toHaveLength(64);
  const signatures = new Set<string>();
  const bySlot = ['head', 'chest', 'legs', 'feet', 'weapon'].map((slot) =>
    items.filter((item) => item.kind === slot),
  );
  // Dress all five slots together, checking the same geometry as normal play.
  for (let i = 0; i < Math.max(...bySlot.map((group) => group.length)); i++) {
    const outfit = bySlot.flatMap((group) => group.slice(i, i + 1));
    const equipment = Object.fromEntries(outfit.map(({ kind, id }) => [kind, id]));
    const actor = createHaru({ ...HARU_APPEARANCE, equipment });
    actor.animate(0.5, 1.2, true);
    actor.root.updateMatrixWorld(true);
    for (const { id } of outfit) {
      const part = actor.root.getObjectByName(id);
      expect(part, id).toBeInstanceOf(Mesh);
      if (!(part instanceof Mesh)) throw Error(id);
      const data = ['position', 'normal', 'color'].map((name) => {
        const attr = part.geometry.getAttribute(name);
        expect(attr.array.every(Number.isFinite), id).toBe(true);
        return [attr.count, attr.array.reduce((acc: number, n: number, i: number) => acc + n * (i % 13), 0)];
      });
      signatures.add(JSON.stringify(data));
    }
    actor.dispose();
  }
  expect(signatures.size).toBe(items.length);
}, 30000);

it('装備の着脱を同じマップで反映し、同じ装備を再生成しない', () => {
  const scene = new Scene();
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const field = addFieldHero(scene, game.player.appearance);
  const original = field.current;
  const weapon = 'common-renshu-no-bou';
  const head = 'aomori-nebuta-no-kabuto';
  const dressed = { ...game.player.appearance, equipment: { weapon, head } };
  field.setAppearance(dressed);
  const worn = field.current;
  expect(worn === original).toBe(false);
  expect(worn.root.getObjectByName('rightElbow')?.getObjectByName(weapon)).toBeDefined();
  expect(worn.root.getObjectByName('head')?.getObjectByName(head)).toBeDefined();
  field.setAppearance({ ...dressed, equipment: { head, weapon } });
  expect(field.current === worn).toBe(true);
  field.setAppearance({ ...dressed, equipment: { head } });
  expect(field.current.root.getObjectByName(weapon)).toBeUndefined();
  field.setAppearance(game.player.appearance);
  expect(field.current.root.getObjectByName(head)).toBeUndefined();
  expect(scene.children).toHaveLength(1);
  field.dispose();
});

it('バトルの頂点データに全5部位を反映する', () => {
  const equipment = {
    weapon: 'common-kaminari-hammer',
    head: 'aomori-jomon-kubikazari',
    chest: 'aomori-meisan-ringo',
    legs: 'aomori-hiba-no-koshiate',
    feet: 'aomori-tsugaru-nuri-boots',
  };
  const model = customHero({ ...HARU_APPEARANCE, equipment });
  expect(model.vertices.every(Number.isFinite)).toBe(true);
  for (const slot of Object.keys(equipment)) {
    const other = customHero({ ...HARU_APPEARANCE, equipment: { ...equipment, [slot]: undefined } });
    expect(model.vertices.length, slot).not.toEqual(other.vertices.length);
  }
}, 15000);

it('バッグに置かれた有効な装備だけを反映し、セーブの外見を変更しない', () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const content = { items: new Map(items.map((item) => [item.id, item])), monsters: new Map() };
  const trial = previewEquipment(game, content, null);
  expect(equippedAppearance(trial).equipment).toEqual(HARU_SAMPLE_OUTFIT);
  expect(game.player.equipment).toEqual({});
  expect(trial.player.appearance).toEqual(game.player.appearance);
  expect(trial.player.appearance).not.toHaveProperty('equipment');
  const bare = previewEquipment(game, content, '');
  expect(equippedAppearance(bare).equipment).toEqual({});
  const head = items.find((it) => it.id === 'aomori-nebuta-no-kabuto')!;
  const ctx = bagContext(trial, content);
  const swapped = putEquip(trial, head, ctx).state;
  expect(equippedAppearance(swapped).equipment.head).toBe(head.id);
  const removed = unequip(swapped, 'head')!;
  expect(equippedAppearance(removed).equipment.head).toBeUndefined();
  delete swapped.party.bagPlacements['eq:head'];
  expect(equippedAppearance(swapped).equipment.head).toBeUndefined();
  trial.progress.islandsCleared = [];
  expect(equippedAppearance(trial).equipment).toEqual({});
  const stick = items.find((it) => it.id === 'common-renshu-no-bou')!;
  expect(equippedAppearance(putEquip(game, stick, bagContext(game, content)).state).equipment).toEqual({
    weapon: stick.id,
  });
});

it('試着の持ち込みはセーブしないローカルのフィールド・戦闘だけで有効', () => {
  const url = new URL('http://127.0.0.1:4174/?debug=field&look=equipment&gear=common-dou-no-ken');
  expect(equipmentPreview(url)).toBe(true);
  url.searchParams.set('debug', 'battle');
  expect(equipmentPreview(url)).toBe(false);
  url.searchParams.set('battleView', '3d');
  expect(equipmentPreview(url)).toBe(true);
  expect(previewBattleUrl(url, 'aomori-ringoron', 'farm').searchParams.get('gear')).toBe('common-dou-no-ken');
  url.hostname = 'example.org';
  expect(equipmentPreview(url)).toBe(false);
  url.searchParams.set('debug', 'field');
  expect(equipmentPreview(url)).toBe(false);
});
