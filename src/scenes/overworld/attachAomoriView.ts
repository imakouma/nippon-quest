import { fieldLight } from './fieldLight';
import { t } from '../../ui/i18n';
import { townFromMap } from '../../shared/walkTowns';
import Phaser from 'phaser';
import { show3dError } from '../../ui/require3d';
import type { AomoriCrossing } from './aomoriCrossing';
import { attachAppleDoor, type AppleDoorPorts } from './appleDoor';
import type { PlayerLocomotionController } from './playerLocomotionController';

type Actor = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;

function isFieldActor(object: Phaser.GameObjects.GameObject): object is Actor {
  if (!(object instanceof Phaser.GameObjects.Sprite || object instanceof Phaser.GameObjects.Image))
    return false;
  if (!object.visible || object.scrollFactorX !== 1 || object.scrollFactorY !== 1) return false;
  const key = object.texture.key;
  if (key === 'fld.gate.open') return false;
  return /^(char\.npc\.|fld\.(michiru|partner|chest|gate|sign|boss\.q))/.test(key);
}

export function attachAomoriView(
  scene: Phaser.Scene,
  locomotion: PlayerLocomotionController,
  tileSize: number,
  options: AppleDoorPorts & {
    mapKey: string;
    crossing: AomoriCrossing;
    isClosed(x: number, y: number): boolean;
  },
) {
  const { mapKey, hidden, appearance } = options;
  const town = townFromMap(mapKey);
  const { POST_UPDATE, PAUSE, SLEEP, SHUTDOWN } = Phaser.Scenes.Events;
  const canvas = scene.game.canvas;
  // Phaser still owns input, map state and the actor poses. Never expose its staging canvas.
  const opacity = canvas.style.opacity;
  canvas.style.opacity = '0';
  canvas.dataset.fieldLoading = 'true';
  const loading = document.createElement('div');
  loading.className = 'nq-loading';
  loading.setAttribute('role', 'status');
  loading.style.pointerEvents = 'none';
  loading.textContent = t('display3d.loading');
  let closed = false;
  // Register walk-in doors before the first movement frame.
  const doors = town ? attachAppleDoor(scene, locomotion, options, town) : undefined;
  const failed = (error: unknown) => {
    if (closed) return;
    loading.remove();
    console.warn('[field] 3D view unavailable', error);
    show3dError(error);
  };
  scene.events.once(SHUTDOWN, () => {
    closed = true;
    delete canvas.dataset.fieldLoading;
    canvas.style.opacity = opacity;
    loading.remove();
  });
  // The name prompt needs the field before movement is unlocked.
  const start = () => {
    if (closed || hidden()) return;
    scene.events.off(POST_UPDATE, start);
    canvas.after(loading);
    if (doors) void doors.load().catch(failed);
    void import('./aomori3d')
      .then(({ mountAomori3d, primeAdjacentMaps }) => {
        if (closed) return;
        primeAdjacentMaps(mapKey, (key, data) => {
          if (!scene.cache.tilemap.exists(key))
            scene.cache.tilemap.add(key, { format: Phaser.Tilemaps.Formats.TILED_JSON, data });
        });
        const view = mountAomori3d(
          scene.game.canvas,
          locomotion,
          tileSize,
          mapKey,
          options.crossing.take(mapKey),
          appearance(),
          town,
          options.isClosed,
        );
        if (!view) return failed(mapKey);
        delete canvas.dataset.fieldLoading;
        loading.remove();
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let lastLight: string | undefined;
        const hide = () => view.update(performance.now(), true, []);
        // Both full-screen and dialogue stages cover the field when a set is present.
        // Transparent conversations must keep the live location behind the actors.
        const stages = document.getElementsByClassName('nq-stage-covers-field');
        let presented = false;
        const update = () => {
          if (doors?.inside() || stages.length) return;
          const light = fieldLight(scene.cameras.main, motion.matches);
          if (light !== lastLight) {
            view.canvas.style.filter = light;
            lastLight = light;
          }
          view.update(performance.now(), false, scene.children.list.filter(isFieldActor));
          if (presented) doors?.prepare();
          presented = true;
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
          options.crossing.leave(view.detach());
        });
        if (scene.sys.isActive()) update();
        else hide();
      })
      .catch(failed);
  };
  scene.events.on(POST_UPDATE, start);
  scene.events.once(SHUTDOWN, () => scene.events.off(POST_UPDATE, start));
  return doors?.enter;
}
