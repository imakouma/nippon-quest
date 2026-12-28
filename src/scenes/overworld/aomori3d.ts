import type { TownId } from '../../shared/walkTowns';
import { createTownResident } from '../../../experiments/aomori-3d/townResident';
import { createAcceleratedContext } from '../../rendering/acceleratedCanvas';
import { createMichiru } from '../../rendering/aomoriAvatar/michiru';
import type { HeroAppearance } from '../../rendering/characters';
import type Phaser from 'phaser';
import * as Three from 'three';
import { bindSignStars } from '../../../experiments/aomori-3d/buildings';
import { createFieldRenderer } from '../../../experiments/aomori-3d/renderer';
import { Orbit } from '../../../experiments/aomori-3d/walk';
import { ELEVATION_UNIT_PX, FIELD_ELEVATION_DATA_KEY } from '../../core/world/terrainElevation';
import type { PlayerLocomotionController } from './playerLocomotionController';

type Actor = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
const facing = { up: 'north', down: 'south', left: 'west', right: 'east' } as const;

export function mountAomori3d(
  gameCanvas: HTMLCanvasElement,
  locomotion: PlayerLocomotionController,
  tileSize: number,
  appearance?: HeroAppearance,
  town?: TownId,
) {
  const canvas = document.createElement('canvas');
  canvas.dataset.region = town ?? 'aomori';
  canvas.id = town ? town + '-town-3d' : 'aomori-field-3d';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', pointerEvents: 'none', imageRendering: 'auto' });
  const context = createAcceleratedContext(canvas, {
    alpha: false,
    antialias: true,
  });
  if (!context) return;
  gameCanvas.parentElement?.after(canvas);
  let view: ReturnType<typeof createFieldRenderer>;
  try {
    view = createFieldRenderer(canvas, context, new Orbit(), appearance, town);
  } catch (error) {
    canvas.remove();
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  let contextLost = false;
  canvas.addEventListener('webglcontextlost', () => {
    contextLost = true;
    canvas.style.display = 'none';
  });
  const updateSign = bindSignStars(view.scene);
  const michiru = createMichiru();
  view.scene.add(michiru.root);
  michiru.root.visible = false;
  const actors = new Map<Actor, Three.Sprite>();
  const residents = new Map<Actor, ReturnType<typeof createTownResident>>();
  const materials = new Map<Phaser.Textures.Frame, Three.SpriteMaterial>();

  function material(frame: Phaser.Textures.Frame) {
    const existing = materials.get(frame);
    if (existing) return existing;
    const bitmap = document.createElement('canvas');
    bitmap.width = frame.cutWidth;
    bitmap.height = frame.cutHeight;
    bitmap
      .getContext('2d')
      ?.drawImage(
        frame.source.image as CanvasImageSource,
        frame.cutX,
        frame.cutY,
        frame.cutWidth,
        frame.cutHeight,
        0,
        0,
        frame.cutWidth,
        frame.cutHeight,
      );
    const map = new Three.CanvasTexture(bitmap);
    map.magFilter = Three.NearestFilter;
    map.colorSpace = Three.SRGBColorSpace;
    const next = new Three.SpriteMaterial({ map, alphaTest: 0.45, depthWrite: true });
    materials.set(frame, next);
    return next;
  }

  function update(now: number, hidden: boolean, visibleActors: readonly Actor[]) {
    if (contextLost) return;
    canvas.hidden = hidden;
    canvas.style.display = hidden ? 'none' : 'block';
    if (hidden) return;
    const rect = gameCanvas.getBoundingClientRect();
    Object.assign(canvas.style, {
      left: rect.left + 'px',
      top: rect.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    });
    for (const sprite of actors.values()) sprite.visible = false;
    for (const resident of residents.values()) resident.root.visible = false;
    michiru.root.visible = false;
    for (const actor of visibleActors) {
      if (!actor.active || !actor.visible || !actor.frame) continue;
      if (actor.texture.key === 'fld.michiru') {
        const elevation = Number(actor.getData(FIELD_ELEVATION_DATA_KEY) ?? 0);
        michiru.root.visible = true;
        michiru.root.position.set(
          actor.x / tileSize - 0.5,
          elevation * 0.35 + 0.53 + Math.sin(now / 180) * 0.082,
          (actor.y + elevation * ELEVATION_UNIT_PX + 14) / tileSize - 0.5,
        );
        michiru.root.rotation.y = { up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 }[
          locomotion.facing
        ];
        michiru.animate(now / 1000);
        continue;
      }
      const npcId = town && actor.getData('townResidentId');
      if (npcId) {
        let resident = residents.get(actor);
        if (!resident) {
          resident = createTownResident(npcId);
          residents.set(actor, resident);
          view.scene.add(resident.root);
        }
        resident.root.visible = true;
        resident.root.position.set(actor.x / tileSize - 0.5, 0, actor.y / tileSize - 0.5);
        const frame = Number(actor.frame.name);
        const heading = [0, -Math.PI / 2, Math.PI / 2, Math.PI][Math.floor(frame / 3)] ?? 0;
        resident.animate(now / 1000, now / 105, frame % 3 !== 1, heading);
        continue;
      }
      const elevation = Number(actor.getData(FIELD_ELEVATION_DATA_KEY) ?? 0);
      const x = actor.x / tileSize - 0.5;
      const z = (actor.y + elevation * ELEVATION_UNIT_PX) / tileSize - 0.5;
      if (updateSign(x, z, actor.texture.key)) continue;
      let sprite = actors.get(actor);
      if (!sprite) {
        sprite = new Three.Sprite();
        actors.set(actor, sprite);
        view.scene.add(sprite);
      }
      sprite.material = material(actor.frame);
      sprite.visible = true;
      sprite.position.set(x, elevation * 0.35 + ((actor.originY - 0.5) * actor.displayHeight) / tileSize, z);
      sprite.scale.set(actor.displayWidth / tileSize, actor.displayHeight / tileSize, 1);
    }
    const { x, y, elevation } = locomotion.fieldPosition;
    canvas.dataset.fieldTile = locomotion.tile().join(',');
    view.frame(now, {
      x,
      z: y,
      y: elevation * 0.35,
      facing: facing[locomotion.facing],
      phase: locomotion.walkPhase,
      moving: locomotion.phase === 'stepping',
    });
  }

  return {
    update,
    setAppearance: view.setAppearance,
    dispose() {
      canvas.remove();
      for (const sprite of actors.values()) view.scene.remove(sprite);
      for (const item of materials.values()) {
        item.map?.dispose();
        item.dispose();
      }
      view.dispose();
    },
  };
}
