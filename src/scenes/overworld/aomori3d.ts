import type { DungeonId } from '../../shared/walkDungeons';
import type { TownId } from '../../shared/walkTowns';
import { createTownResident } from '../../../experiments/aomori-3d/townResident';
import { createAcceleratedContext } from '../../rendering/acceleratedCanvas';
import { createMichiru } from '../../rendering/aomoriAvatar/michiru';
import { createFieldBoss } from '../../rendering/aomoriAvatar/fieldBoss';
import type { HeroAppearance } from '../../rendering/characters';
import type Phaser from 'phaser';
import * as Three from 'three';
import { bindSignStars } from '../../../experiments/aomori-3d/buildings';
import { createFieldRenderer } from '../../../experiments/aomori-3d/renderer';
import { height } from '../../../experiments/aomori-3d/field';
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
  dungeon?: DungeonId,
) {
  const canvas = document.createElement('canvas');
  canvas.dataset.region = dungeon ?? town ?? 'aomori';
  canvas.id = dungeon ? dungeon + '-dungeon-3d' : town ? town + '-town-3d' : 'aomori-field-3d';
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
    view = createFieldRenderer(canvas, context, new Orbit(), appearance, town, dungeon);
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
  const actors = new Map<Actor, Three.Sprite | Three.Mesh>();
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
    for (const [actor, object] of actors) {
      if (object instanceof Three.Mesh && object.visible && (!actor.active || !actor.visible))
        view.refreshShadows();
      object.visible = false;
    }
    for (const resident of residents.values()) resident.root.visible = false;
    michiru.root.visible = false;
    const player = locomotion.fieldPosition;
    // Include the camera margins and shadow casters; build distant bosses only as Haru approaches.
    const bossRange = 20 * Math.max(1, rect.width / Math.max(1, rect.height));
    let dungeonBossVisible = false;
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
      // Phaser owns rewards and boss progress. Only mirror their current presentation.
      if (view.dungeon) {
        const key = actor.texture.key;
        if (key === 'fld.chest' || key === 'fld.chest.open') {
          view.dungeon.setChest(x, z, key === 'fld.chest.open');
          continue;
        }
        if (key === 'fld.boss.q' || actor.getData('fieldBossId')) {
          dungeonBossVisible = true;
          continue;
        }
      }
      if (updateSign(x, z, actor.texture.key)) continue;
      let object = actors.get(actor);
      if (!object) {
        const bossId: string | undefined = actor.getData('fieldBossId');
        if (bossId && Math.hypot(player.x - x, player.y - z) > bossRange) continue;
        const boss = bossId ? createFieldBoss(bossId) : undefined;
        if (boss) {
          const tileX = Math.round(x);
          const tileZ = Math.round(z);
          boss.position.set(tileX, height(tileX, tileZ), tileZ);
          view.refreshShadows();
        }
        object = boss ?? new Three.Sprite();
        actors.set(actor, object);
        view.scene.add(object);
      }
      object.visible = true;
      if (object instanceof Three.Mesh) {
        const { x: bx, z: bz } = object.position;
        if (Math.hypot(player.x - bx, player.y - bz) > bossRange) continue;
        const heading = Math.atan2(player.x - bx, player.y - bz);
        const turn = Math.round(heading / (Math.PI / 4)) * (Math.PI / 4);
        if (object.rotation.y !== turn) {
          object.rotation.y = turn;
          view.refreshShadows();
        }
        continue;
      }
      object.material = material(actor.frame);
      object.position.set(x, elevation * 0.35 + ((actor.originY - 0.5) * actor.displayHeight) / tileSize, z);
      object.scale.set(actor.displayWidth / tileSize, actor.displayHeight / tileSize, 1);
      if (view.dungeon && actor.texture.key.startsWith('fld.sign')) {
        // The tablet replaces the old signpost. Its star still shows discovery and challenge progress.
        object.position.y += 1.24;
        object.scale.multiplyScalar(0.6);
      }
    }
    view.dungeon?.setBoss(dungeonBossVisible);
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
      for (const item of materials.values()) {
        item.map?.dispose();
        item.dispose();
      }
      view.dispose();
    },
  };
}
