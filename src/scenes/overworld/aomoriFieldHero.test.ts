import { Box3, Mesh, Scene } from 'three';
import { expect, test, vi } from 'vitest';
import { addFieldHero } from '../../../experiments/aomori-3d/fieldHero';

test('床屋で確定した髪型を、町を読み直さずに一度だけ反映する', () => {
  const scene = new Scene();
  const initial = { hair: 1, skin: 1, cloth: 5, hairStyle: 0 };
  const hero = addFieldHero(scene, initial);
  const first = hero.current.root;
  const before = new Box3().setFromObject(first.getObjectByName('head')!, true);
  const disposed = vi.fn();
  first.traverse((part) => {
    if (part instanceof Mesh) part.geometry.addEventListener('dispose', disposed);
  });

  hero.setAppearance({ ...initial });
  expect(hero.current.root).toBe(first);
  expect(disposed).not.toHaveBeenCalled();

  const cut = { ...initial, hairStyle: 2 };
  hero.setAppearance(cut);
  const second = hero.current.root;
  expect(second).not.toBe(first);
  const after = new Box3().setFromObject(second.getObjectByName('head')!, true);
  expect(after.equals(before)).toBe(false);
  expect(disposed).toHaveBeenCalled();
  expect(scene.children).toEqual([second]);
  hero.setAppearance({ ...cut });
  expect(hero.current.root).toBe(second);
  hero.setAppearance({ ...cut, bodyType: 3 });
  const small = hero.current.root;
  expect(small).not.toBe(second);
  expect(new Box3().setFromObject(small.getObjectByName('head')!, true).max.y).toBeLessThan(after.max.y);
  expect(scene.children).toEqual([small]);
  hero.dispose();
  expect(scene.children).toHaveLength(0);
});
