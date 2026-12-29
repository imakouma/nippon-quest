import { placeBoss } from '../../../experiments/aomori-3d/actorClearance';
import { show3dError } from '../../ui/require3d';
import type { DungeonRoute } from '../../shared/walkDungeons';
import type { TownId } from '../../shared/walkTowns';
import { createTownResident } from '../../../experiments/aomori-3d/townResident';
import { createAcceleratedContext } from '../../rendering/acceleratedCanvas';
import { createMichiru } from '../../rendering/aomoriAvatar/michiru';
import { animateFieldBoss, createFieldBoss } from '../../rendering/aomoriAvatar/fieldBoss';
import type { HeroAppearance } from '../../rendering/characters';
import type Phaser from 'phaser';
import * as Three from 'three';
import { mountFieldSigns } from '../../../experiments/aomori-3d/fieldSigns';
import { createFieldRenderer } from '../../../experiments/aomori-3d/renderer';
import { createField } from '../../../experiments/aomori-3d/fieldModel';
import { outdoorTarget } from '../../../experiments/aomori-3d/regions';
import { Orbit } from '../../../experiments/aomori-3d/walk';
import { ELEVATION_UNIT_PX, FIELD_ELEVATION_DATA_KEY } from '../../core/world/terrainElevation';
import type { PlayerLocomotionController } from './playerLocomotionController';
import type { FieldPartnerPose } from './fieldPartner';

type Actor = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
const facing = { up: 'north', down: 'south', left: 'west', right: 'east' } as const;

export function mountAomori3d(
  gameCanvas: HTMLCanvasElement,
  locomotion: PlayerLocomotionController,
  tileSize: number,
  mapKey: string,
  appearance?: HeroAppearance,
  town?: TownId,
  dungeon?: DungeonRoute,
) {
  // Resolve the actual map after the lazy import. The caller handles missing or unsupported maps.
  const outdoor = outdoorTarget(mapKey);
  const region = dungeon?.id ?? town ?? outdoor;
  if (!region) return;
  const canvas = document.createElement('canvas');
  canvas.dataset.region = region;
  canvas.id = mapKey + '-3d';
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
    view = createFieldRenderer(
      canvas,
      context,
      new Orbit(),
      appearance,
      town,
      dungeon,
      outdoor ? createField(outdoor) : undefined,
    );
  } catch (error) {
    canvas.remove();
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  let contextLost = false;
  const lost = () => {
    contextLost = true;
    gameCanvas.dataset.fieldLoading = 'true';
    show3dError();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const signs = mountFieldSigns(view.scene, outdoor ? view.height : () => 0, !!dungeon, view.refreshShadows);
  const michiru = createMichiru();
  view.scene.add(michiru.root);
  michiru.root.visible = false;
  const actors = new Map<Actor, Three.Sprite | NonNullable<ReturnType<typeof createFieldBoss>>>();
  const residents = new Map<Actor, ReturnType<typeof createTownResident>>();
  const materials = new Map<Phaser.Textures.Frame, Three.SpriteMaterial>();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const shadowHeading = new WeakMap<Three.Mesh, number>();
  let guideLift = 0;
  let lastFrame = 0;
  let lastShadowUpdate = 0;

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
    if (hidden) {
      lastFrame = 0;
      return;
    }
    const delta = lastFrame ? Math.min(100, now - lastFrame) : 0;
    lastFrame = now;
    const rect = gameCanvas.getBoundingClientRect();
    Object.assign(canvas.style, {
      left: rect.left + 'px',
      top: rect.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    });
    for (const [actor, object] of actors) {
      const partner: FieldPartnerPose | undefined = actor.data?.get('fieldPartner');
      if (!actor.active || (partner && object.name !== partner.id)) {
        view.scene.remove(object);
        actors.delete(actor);
        if (object instanceof Three.Mesh) {
          object.geometry.dispose();
          object.material.dispose();
          view.refreshShadows();
        }
      } else if (!actor.visible && object.visible) {
        object.visible = false;
        if (object instanceof Three.Mesh) view.refreshShadows();
      } else if (object instanceof Three.Sprite) {
        object.visible = false;
      }
    }
    for (const resident of residents.values()) resident.root.visible = false;
    michiru.root.visible = false;
    const player = locomotion.fieldPosition;
    // Include the camera margins and shadow casters; build distant bosses only as Haru approaches.
    const bossRange = 20 * Math.max(1, rect.width / Math.max(1, rect.height));
    let companion: FieldPartnerPose | undefined;
    let dungeonBossVisible = false;
    let shadowTurned = false;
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
      const npcId = actor.data?.get('townResidentId');
      if (npcId) {
        let resident = residents.get(actor);
        if (!resident) {
          resident = createTownResident(npcId);
          residents.set(actor, resident);
          view.scene.add(resident.root);
        }
        resident.root.visible = true;
        const x = actor.x / tileSize - 0.5;
        const z = actor.y / tileSize - 0.5;
        // The ferry sprite stands on the first plank, just above the shoreline.
        const foot = outdoor && npcId === 'ferry' ? view.height(x, z) + 0.115 : 0;
        resident.root.position.set(x, foot, z);
        view.placeResident?.(resident.root.position);
        const frame = Number(actor.frame.name);
        const heading =
          npcId === 'ferry' && Math.hypot(player.x - x, player.y - z) < 3
            ? Math.atan2(player.x - x, player.y - z)
            : ([0, -Math.PI / 2, Math.PI / 2, Math.PI][Math.floor(frame / 3)] ?? 0);
        resident.animate(now / 1000, now / 105, frame % 3 !== 1, heading);
        continue;
      }
      const elevation = Number(actor.getData(FIELD_ELEVATION_DATA_KEY) ?? 0);
      const x = actor.x / tileSize - 0.5;
      const z = (actor.y + elevation * ELEVATION_UNIT_PX) / tileSize - 0.5;
      // Phaser owns rewards and boss progress. Only mirror their current presentation.
      if (view.boxes) {
        const key = actor.texture.key;
        if (key === 'fld.chest' || key === 'fld.chest.open') {
          view.boxes.setChest(x, z, key === 'fld.chest.open');
          continue;
        }
      }
      if (actor.texture.key.startsWith('fld.sign')) {
        signs.show(x, z, actor.texture.key);
        continue;
      }
      const partner: FieldPartnerPose | undefined = actor.data?.get('fieldPartner');
      let object = actors.get(actor);
      if (!object) {
        const bossId: string | undefined = town ? undefined : actor.data?.get('fieldBossId');
        if (bossId && Math.hypot(player.x - x, player.y - z) > bossRange) continue;
        const id = partner?.id ?? bossId;
        const model = id ? createFieldBoss(id) : undefined;
        if (model && partner) {
          model.scale.setScalar(0.45);
          model.castShadow = false;
        } else if (model) {
          const tileX = Math.round(x);
          const tileZ = Math.round(z);
          model.position.set(tileX, view.dungeon ? elevation * 0.35 : view.height(tileX, tileZ), tileZ);
          placeBoss(model, view.bossScenery, view.bossProps);
          model.rotation.y = Math.atan2(player.x - model.position.x, player.y - model.position.z);
          shadowHeading.set(model, model.rotation.y);
          view.refreshShadows();
        }
        object = model ?? new Three.Sprite();
        if (partner) object.name = partner.id;
        actors.set(actor, object);
        view.scene.add(object);
      }
      if (object instanceof Three.Mesh) {
        if (partner) {
          companion = partner;
          object.visible = true;
          object.position.set(partner.x, elevation * 0.35 + partner.lift, partner.z);
          const heading = Math.atan2(player.x - partner.x, player.y - partner.z);
          animateFieldBoss(object, now, delta, heading, reducedMotion.matches);
          continue;
        }
        const { x: bx, z: bz } = object.position;
        const dx = player.x - bx;
        const dz = player.y - bz;
        const nearby = Math.hypot(dx, dz) <= bossRange;
        if (object.visible !== nearby) view.refreshShadows();
        object.visible = nearby;
        if (!nearby) continue;
        if (object.material.opacity !== actor.alpha) {
          object.material.opacity = actor.alpha;
          object.material.transparent = actor.alpha < 1;
        }
        animateFieldBoss(
          object,
          now,
          delta,
          dx || dz ? Math.atan2(dx, dz) : undefined,
          reducedMotion.matches,
        );
        // A rotating boss shares the field's cached shadow map with the entire landscape.
        if (
          now - lastShadowUpdate >= 180 &&
          Math.abs(object.rotation.y - (shadowHeading.get(object) ?? 0)) > 0.12
        ) {
          shadowTurned = true;
          shadowHeading.set(object, object.rotation.y);
        }
        continue;
      }
      if (view.dungeon && (actor.texture.key === 'fld.boss.q' || actor.getData('fieldBossId'))) {
        // Keep the shrine's seal only when this guardian lacks a solid model.
        dungeonBossVisible = true;
        object.visible = false;
        continue;
      }
      object.visible = true;
      object.material = material(actor.frame);
      object.position.set(x, elevation * 0.35 + ((actor.originY - 0.5) * actor.displayHeight) / tileSize, z);
      object.scale.set(actor.displayWidth / tileSize, actor.displayHeight / tileSize, 1);
      if (outdoor && actor.texture.key === 'fld.gate.closed') object.position.y += object.scale.y / 2;
    }
    // Michiru and the follower can both take the same side when Haru turns.
    const guide = michiru.root.position;
    const close = companion && Math.hypot(guide.x - companion.x, guide.z - companion.z) < 0.9;
    guideLift = Three.MathUtils.damp(guideLift, close ? 0.68 : 0, 14, delta / 1000);
    if (michiru.root.visible) guide.y += guideLift;
    signs.finish(reducedMotion.matches ? 0 : now);
    view.dungeon?.setBoss(dungeonBossVisible);
    if (shadowTurned) {
      view.refreshShadows();
      lastShadowUpdate = now;
    }
    const { x, y, elevation } = locomotion.fieldPosition;
    if (canvas.dataset.fieldPartner !== companion?.id) {
      if (companion) canvas.dataset.fieldPartner = companion.id;
      else delete canvas.dataset.fieldPartner;
    }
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
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.remove();
      for (const item of materials.values()) {
        item.map?.dispose();
        item.dispose();
      }
      view.dispose();
    },
  };
}
