import type { HeroAppearance } from '../../rendering/characters';
import Phaser from 'phaser';
import { ENEMY_BILLBOARD_DATA_KEY } from '../../rendering/overworld/terrainMeshGeometry';
import type { PlayerLocomotionController } from './playerLocomotionController';

type Actor = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;

function isFieldActor(object: Phaser.GameObjects.GameObject): object is Actor {
  if (!(object instanceof Phaser.GameObjects.Sprite || object instanceof Phaser.GameObjects.Image))
    return false;
  if (!object.visible || object.scrollFactorX !== 1 || object.scrollFactorY !== 1) return false;
  const key = object.texture.key;
  return (
    /^(char\.npc\.|fld\.(michiru|chest|gate|sign|boss\.q))/.test(key) ||
    object.getData(ENEMY_BILLBOARD_DATA_KEY) === true
  );
}

export function attachAomoriView(
  scene: Phaser.Scene,
  locomotion: PlayerLocomotionController,
  tileSize: number,
  {
    mapKey,
    hidden,
    appearance,
  }: {
    mapKey: string;
    hidden: () => boolean;
    appearance: () => HeroAppearance | undefined;
  },
) {
  if (mapKey !== 'aomori-field' && mapKey !== 'aomori-town') return;
  const town = mapKey === 'aomori-town';
  const { POST_UPDATE, PAUSE, SLEEP, SHUTDOWN } = Phaser.Scenes.Events;
  let closed = false;
  scene.events.once(SHUTDOWN, () => {
    closed = true;
  });
  // The opening dialogue and cutscenes get the startup frame budget first.
  const start = () => {
    if (scene.game.canvas.dataset.inputReady !== 'true' || hidden()) return;
    scene.events.off(POST_UPDATE, start);
    void import('./aomori3d')
      .then(({ mountAomori3d }) => {
        if (closed) return;
        const view = mountAomori3d(scene.game.canvas, locomotion, tileSize, appearance(), town);
        if (!view) return;
        const update = () =>
          view.update(performance.now(), hidden(), scene.children.list.filter(isFieldActor));
        const hide = () => view.update(performance.now(), true, []);
        scene.events.on(POST_UPDATE, update);
        scene.events.on(PAUSE, hide);
        scene.events.on(SLEEP, hide);
        scene.events.once(SHUTDOWN, () => {
          scene.events.off(POST_UPDATE, update);
          scene.events.off(PAUSE, hide);
          scene.events.off(SLEEP, hide);
          view.dispose();
        });
        if (scene.sys.isActive()) update();
        else hide();
      })
      .catch((error: unknown) => console.warn('[field] 3D view unavailable', error));
  };
  scene.events.on(POST_UPDATE, start);
  scene.events.once(SHUTDOWN, () => scene.events.off(POST_UPDATE, start));
}
