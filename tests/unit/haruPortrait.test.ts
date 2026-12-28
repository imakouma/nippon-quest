import { Box3, Vector3, type WebGLRenderer } from 'three';
import { expect, it, vi } from 'vitest';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { createHaruStage } from '../../src/rendering/aomoriAvatar/portrait';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';

it('体型見本は同じ縮尺で全身を収め、選んだ体型と顔の高さに戻る', () => {
  const look = { ...HARU_APPEARANCE, bodyType: 3, hairStyle: 2 };
  const actor = createHaru(look);
  const setBody = vi.spyOn(actor, 'setBodyType');
  const renderer = {
    setSize: vi.fn(),
    render: vi.fn(),
    domElement: { toDataURL: () => String(setBody.mock.lastCall?.[0]) },
  };
  const stage = createHaruStage(renderer as unknown as WebGLRenderer);
  stage.scene.add(actor.root);
  const bounds = () => new Box3().setFromObject(actor.root, true);
  const before = bounds();
  const bodies = vi.fn();
  renderer.render.mockImplementation(() => {
    stage.camera.updateMatrixWorld();
    const box = bounds();
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z])
        expect(Math.abs(new Vector3(0, y, z).project(stage.camera).y)).toBeLessThan(1);
  });
  stage.thumbnails(actor, look, { bodyType: bodies });
  expect(bodies).toHaveBeenCalledWith(['0', '1', '2', '3']);
  expect(renderer.setSize).toHaveBeenCalledTimes(1);
  expect(renderer.render).toHaveBeenCalledTimes(4);
  expect(bounds()).toEqual(before);
  stage.thumbnails(actor, { ...look, bodyType: 0 }, { bodyType: bodies });
  expect(renderer.render).toHaveBeenCalledTimes(4);
  stage.thumbnails(actor, { ...look, cloth: 6 }, { bodyType: bodies });
  expect(renderer.render).toHaveBeenCalledTimes(8);
  renderer.render.mockReset();
  stage.thumbnails(actor, look, { eyes: vi.fn() });
  const head = actor.root.getObjectByName('head')!.getWorldPosition(new Vector3());
  stage.camera.updateMatrixWorld();
  expect(Math.abs(head.project(stage.camera).y)).toBeLessThan(0.25);
  actor.dispose();
}, 20_000);
