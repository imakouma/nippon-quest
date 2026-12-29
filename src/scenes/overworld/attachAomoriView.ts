import { ENCLAVES } from '../../core/content/enclaves';
import { dungeonFromMap } from '../../shared/walkDungeons';
import { isWalkTown } from '../../shared/walkTowns';
import Phaser from 'phaser';
import { ENEMY_BILLBOARD_DATA_KEY } from '../../rendering/overworld/terrainMeshGeometry';
import { attachFieldBossModels } from './attachFieldBossModels';
import { attachAppleDoor, type AppleDoorPorts } from './appleDoor';
import type { PlayerLocomotionController } from './playerLocomotionController';

type Actor = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;

function isFieldActor(object: Phaser.GameObjects.GameObject): object is Actor {
  if (!(object instanceof Phaser.GameObjects.Sprite || object instanceof Phaser.GameObjects.Image))
    return false;
  if (!object.visible || object.scrollFactorX !== 1 || object.scrollFactorY !== 1) return false;
  const key = object.texture.key;
  if (key === 'fld.gate.open') return false;
  return (
    /^(char\.npc\.|fld\.(michiru|chest|gate|sign|boss\.q))/.test(key) ||
    object.data?.has('fieldPartner') ||
    object.data?.get(ENEMY_BILLBOARD_DATA_KEY) === true
  );
}

export function attachAomoriView(
  scene: Phaser.Scene,
  locomotion: PlayerLocomotionController,
  tileSize: number,
  options: AppleDoorPorts & { mapKey: string },
) {
  const { mapKey, hidden, appearance } = options;
  const region = mapKey.endsWith('-town') ? mapKey.slice(0, -5) : null;
  const town = isWalkTown(region) ? region : undefined;
  const dungeon = dungeonFromMap(mapKey);
  const island = ENCLAVES.some((e) => e.enclaveId === mapKey);
  const field = mapKey.endsWith('-field');
  if (!field && !town && !dungeon && !island) {
    if (/-(dungeon|secret)$/.test(mapKey)) attachFieldBossModels(scene, locomotion, tileSize, hidden);
    return;
  }
  const { POST_UPDATE, PAUSE, SLEEP, SHUTDOWN } = Phaser.Scenes.Events;
  let closed = false;
  // Door movement is available on the first playable frame, including the 2D field.
  let doors = town === 'iwate' ? attachAppleDoor(scene, locomotion, options, town) : undefined;
  const fallback = () => {
    if (!closed && field) attachFieldBossModels(scene, locomotion, tileSize, hidden);
  };
  scene.events.once(SHUTDOWN, () => {
    closed = true;
  });
  // The opening dialogue and cutscenes get the startup frame budget first.
  const start = () => {
    if (scene.game.canvas.dataset.inputReady !== 'true' || hidden()) return;
    scene.events.off(POST_UPDATE, start);
    if (town)
      void import('../../../experiments/aomori-3d/interior/room')
        .then(() => {
          if (!closed && !doors) doors = attachAppleDoor(scene, locomotion, options, town);
        })
        .catch((error: unknown) => console.warn('[field] town interiors unavailable', error));
    void import('./aomori3d')
      .then(({ mountAomori3d }) => {
        if (closed) return;
        const view = mountAomori3d(
          scene.game.canvas,
          locomotion,
          tileSize,
          mapKey,
          appearance(),
          town,
          dungeon,
        );
        if (!view) return fallback();
        const hide = () => view.update(performance.now(), true, []);
        const update = () => {
          if (hidden() || doors?.inside()) hide();
          else view.update(performance.now(), false, scene.children.list.filter(isFieldActor));
        };
        const syncHero = () => view.setAppearance(appearance());
        scene.registry.events.on('changedata-game', syncHero);
        scene.events.on(POST_UPDATE, update);
        scene.events.on(PAUSE, hide);
        scene.events.on(SLEEP, hide);
        scene.events.once(SHUTDOWN, () => {
          scene.registry.events.off('changedata-game', syncHero);
          scene.events.off(POST_UPDATE, update);
          scene.events.off(PAUSE, hide);
          scene.events.off(SLEEP, hide);
          view.dispose();
        });
        if (scene.sys.isActive()) update();
        else hide();
      })
      .catch((error: unknown) => {
        console.warn('[field] 3D view unavailable', error);
        fallback();
      });
  };
  scene.events.on(POST_UPDATE, start);
  scene.events.once(SHUTDOWN, () => scene.events.off(POST_UPDATE, start));
  if (town === 'iwate') return doors?.enter;
}
