import { placeBoss } from '../../../experiments/aomori-3d/actorClearance';
import { TOUCH_SCREEN } from '../../ui/overlay';
import { show3dError } from '../../ui/require3d';
import { dungeonFromMap } from '../../shared/walkDungeons';
import { townFromMap, type TownId } from '../../shared/walkTowns';
import { createTownResident } from '../../../experiments/aomori-3d/townResident';
import { createAcceleratedContext } from '../../rendering/acceleratedCanvas';
import { createMichiru } from '../../rendering/aomoriAvatar/michiru';
import { animateFieldBoss, createFieldBoss } from '../../rendering/aomoriAvatar/fieldBoss';
import { facingAngle } from '../../shared/walkDirection';
import type { Dir, HeroAppearance } from '../../rendering/characters';
import type Phaser from 'phaser';
import * as Three from 'three';
import { mountFieldPassages } from '../../../experiments/aomori-3d/fieldPassages';
import { mountFieldSigns } from '../../../experiments/aomori-3d/fieldSigns';
import { AomoriLayers } from './aomoriLayers';
export { primeAdjacentMaps } from './aomoriLayers';
import { prepareFieldRenderer, type createFieldRenderer } from '../../../experiments/aomori-3d/renderer';
import { createField } from '../../../experiments/aomori-3d/fieldModel';
import { outdoorTarget } from '../../../experiments/aomori-3d/regions';
import { Orbit } from '../../../experiments/aomori-3d/walk';
import { ELEVATION_UNIT_PX, FIELD_ELEVATION_DATA_KEY } from '../../core/world/terrainElevation';
import type { PlayerLocomotionController } from './playerLocomotionController';
import type { FieldPartnerPose } from './fieldPartner';

type Actor = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;

function createStage() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', pointerEvents: 'none', imageRendering: 'auto' });
  const context = createAcceleratedContext(canvas, { alpha: false, antialias: true });
  if (!context) return;
  const renderer = new Three.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  const layers = new AomoriLayers<ReturnType<typeof createLayer>>();
  return {
    canvas,
    context,
    renderer,
    layers,
    dispose() {
      canvas.remove();
      layers.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type AomoriStage = NonNullable<ReturnType<typeof createStage>>;

export function mountAomori3d(
  gameCanvas: HTMLCanvasElement,
  locomotion: PlayerLocomotionController,
  tileSize: number,
  mapKey: string,
  previous?: AomoriStage,
  appearance?: HeroAppearance,
  town?: TownId,
  isClosed?: (x: number, y: number) => boolean,
) {
  const outdoor = outdoorTarget(mapKey);
  const region = dungeonFromMap(mapKey)?.id ?? town ?? outdoor;
  if (!region) return previous?.dispose();
  const stage = previous ?? createStage();
  if (!stage) return;
  const { canvas, context, renderer, layers } = stage;
  canvas.dataset.region = region;
  canvas.id = mapKey + '-3d';
  delete canvas.dataset.fieldTile;
  delete canvas.dataset.fieldPartner;
  gameCanvas.parentElement?.after(canvas);
  function* build(key: string) {
    const destination = key === mapKey ? outdoor : outdoorTarget(key);
    const city = key === mapKey ? town : townFromMap(key);
    const dungeon = dungeonFromMap(key);
    const source = destination ? createField(destination) : undefined;
    const view = yield* prepareFieldRenderer(
      canvas,
      context,
      new Orbit(),
      appearance,
      city,
      dungeon,
      source,
      renderer,
    );
    return createLayer(gameCanvas, canvas, tileSize, view, source, !!city, !!dungeon);
  }
  let active: ReturnType<typeof createLayer>;
  try {
    active = layers.open(mapKey, build);
    active.refocus();
    active.setAppearance(appearance);
  } catch (error) {
    stage.dispose();
    throw error;
  }
  let presented = false;
  const releaseHidden = () => {
    if (document.hidden) layers.releaseOther(mapKey);
  };
  document.addEventListener('visibilitychange', releaseHidden);
  const lost = () => {
    gameCanvas.dataset.fieldLoading = 'true';
    show3dError();
  };
  canvas.addEventListener('webglcontextlost', lost);
  return {
    canvas,
    setAppearance: active.setAppearance,
    update(now: number, hidden: boolean, actors: readonly Actor[]) {
      if (context.isContextLost()) return;
      active.update(now, hidden, actors, locomotion);
      if (hidden || document.hidden) return;
      // Never delay the first visible frame. Advance the other map only after drawing this one.
      if (presented) {
        const { x, y } = locomotion.fieldPosition;
        layers.approach(mapKey, x, y, build, locomotion.phase === 'stepping' ? 3 : 6, isClosed);
      }
      presented = true;
    },
    detach() {
      document.removeEventListener('visibilitychange', releaseHidden);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.remove();
      active.detach();
      return stage;
    },
  };
}

function createLayer(
  gameCanvas: HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  tileSize: number,
  view: ReturnType<typeof createFieldRenderer>,
  source: ReturnType<typeof createField> | undefined,
  town: boolean,
  dungeon: boolean,
) {
  const relief = source?.relief ?? (() => 0);
  const outdoor = !!source;
  const signs = mountFieldSigns(view.scene, outdoor ? view.height : () => 0, dungeon, view.refreshShadows);
  const passages = mountFieldPassages(view.scene, source, dungeon, view.refreshShadows);
  const michiru = createMichiru();
  view.scene.add(michiru.root);
  michiru.root.visible = false;
  const actors = new Map<Actor, NonNullable<ReturnType<typeof createFieldBoss>>>();
  const residents = new Map<string, ReturnType<typeof createTownResident>[]>();
  const touch = matchMedia(TOUCH_SCREEN);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const shadowHeading = new WeakMap<Three.Mesh, number>();
  let guideLift = 0;
  let lastFrame = 0;
  let lastShadowUpdate = 0;

  function update(
    now: number,
    hidden: boolean,
    visibleActors: readonly Actor[],
    locomotion: PlayerLocomotionController,
  ) {
    canvas.hidden = hidden;
    canvas.style.display = hidden ? 'none' : 'block';
    if (hidden) {
      lastFrame = 0;
      return;
    }
    const delta = lastFrame ? Math.min(100, now - lastFrame) : 0;
    lastFrame = now;
    const rect = gameCanvas.getBoundingClientRect();
    const bounds = touch.matches ? rect : (gameCanvas.parentElement?.getBoundingClientRect() ?? rect);
    Object.assign(canvas.style, {
      left: rect.left + 'px',
      top: bounds.top + 'px',
      width: rect.width + 'px',
      height: bounds.height + 'px',
    });
    for (const [actor, object] of actors) {
      const partner: FieldPartnerPose | undefined = actor.data?.get('fieldPartner');
      if (!actor.active || (partner && object.name !== partner.id)) {
        view.scene.remove(object);
        actors.delete(actor);
        object.skeleton.dispose();
        object.geometry.dispose();
        object.material.dispose();
        view.refreshShadows();
      } else if (!actor.visible && object.visible) {
        object.visible = false;
        view.refreshShadows();
      }
    }
    for (const group of residents.values()) for (const resident of group) resident.root.visible = false;
    michiru.root.visible = false;
    const player = locomotion.fieldPosition;
    // Include the camera margins and shadow casters; build distant bosses only as Haru approaches.
    const bossRange = 20 * Math.max(1, rect.width / Math.max(1, rect.height));
    let companion: FieldPartnerPose | undefined;
    let dungeonBossVisible = false;
    let refreshBossShadow = false;
    for (const actor of visibleActors) {
      if (!actor.active || !actor.visible || !actor.frame) continue;
      if (actor.texture.key === 'fld.michiru') {
        const elevation = Number(actor.getData(FIELD_ELEVATION_DATA_KEY) ?? 0);
        const mx = actor.x / tileSize - 0.5,
          mz = (actor.y + elevation * ELEVATION_UNIT_PX + 14) / tileSize - 0.5;
        michiru.root.visible = true;
        michiru.root.position.set(
          mx,
          relief(mx, mz) +
            elevation * 0.35 +
            0.53 +
            (reducedMotion.matches ? 0 : Math.sin(now / 180) * 0.082),
          mz,
        );
        const heading: Dir | undefined = actor.getData('michiruFacing');
        const turn = (heading ? facingAngle(heading) : locomotion.heading) - michiru.root.rotation.y;
        michiru.root.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) *
          (reducedMotion.matches ? 1 : Three.MathUtils.damp(0, 1, 22, delta / 1000));
        michiru.animate(
          now / 1000,
          locomotion.phase === 'stepping',
          reducedMotion.matches,
          Math.atan2(Math.sin(turn), Math.cos(turn)),
        );
        continue;
      }
      const npcId = actor.data?.get('townResidentId');
      if (npcId) {
        const group = residents.get(npcId) ?? [];
        let resident = group.find((model) => !model.root.visible);
        if (!resident) {
          resident = createTownResident(npcId);
          group.push(resident);
          residents.set(npcId, group);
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
        const walking = frame % 3 !== 1;
        const distance = Math.hypot(player.x - x, player.y - z);
        // Nearby residents can look at Haru between steps without redirecting their patrol.
        const heading =
          !walking && distance > 0.01 && distance < (npcId === 'ferry' ? 3 : 1.6)
            ? Math.atan2(player.x - x, player.y - z)
            : ([0, -Math.PI / 2, Math.PI / 2, Math.PI][Math.floor(frame / 3)] ?? 0);
        const along = x * Math.round(Math.sin(heading)) + z * Math.round(Math.cos(heading));
        resident.animate(
          now / 1000,
          along,
          walking,
          heading,
          reducedMotion.matches,
          distance < (npcId === 'ferry' ? 3 : 1.6),
        );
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
      if (actor.texture.key === 'fld.gate.closed') {
        passages.gate(x, z);
        continue;
      }
      if (actor.texture.key === 'fld.gate') {
        // Exit markers are anchored at the far edge of the tile.
        passages.exit(x, z - 0.5, elevation * 0.35 + relief(x, z - 0.5));
        continue;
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
        if (!model) {
          if (view.dungeon && bossId) dungeonBossVisible = true;
          continue;
        }
        if (partner) {
          model.scale.setScalar(0.45);
          model.castShadow = false;
        } else {
          const tileX = Math.round(x);
          const tileZ = Math.round(z);
          model.position.set(tileX, view.dungeon ? elevation * 0.35 : view.height(tileX, tileZ), tileZ);
          placeBoss(model, view.bossScenery, view.bossProps);
          model.rotation.y = Math.atan2(player.x - model.position.x, player.y - model.position.z);
          shadowHeading.set(model, model.rotation.y);
          view.refreshShadows();
        }
        object = model;
        if (partner) object.name = partner.id;
        actors.set(actor, object);
        view.scene.add(object);
      }
      if (partner) {
        companion = partner;
        object.visible = true;
        object.position.set(
          partner.x,
          relief(partner.x, partner.z) + elevation * 0.35 + (reducedMotion.matches ? 0 : partner.lift),
          partner.z,
        );
        const heading = Math.atan2(player.x - partner.x, player.y - partner.z);
        animateFieldBoss(object, now, delta, heading, reducedMotion.matches, true);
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
      animateFieldBoss(object, now, delta, dx || dz ? Math.atan2(dx, dz) : undefined, reducedMotion.matches);
      // The entire landscape shares this map. Only sample idle poses at close range.
      const elapsed = now - lastShadowUpdate;
      const turned = Math.abs(object.rotation.y - (shadowHeading.get(object) ?? 0)) > 0.12;
      if (
        (elapsed >= 180 && turned) ||
        (!reducedMotion.matches && elapsed >= 260 && dx * dx + dz * dz < 64)
      ) {
        refreshBossShadow = true;
        shadowHeading.set(object, object.rotation.y);
      }
    }
    // Michiru and the follower can both take the same side when Haru turns.
    const guide = michiru.root.position;
    const close = companion && Math.hypot(guide.x - companion.x, guide.z - companion.z) < 0.9;
    guideLift = Three.MathUtils.damp(guideLift, close ? 0.68 : 0, 14, delta / 1000);
    if (michiru.root.visible) guide.y += guideLift;
    signs.finish(reducedMotion.matches ? 0 : now);
    passages.finish(reducedMotion.matches ? 0 : now);
    view.dungeon?.setBoss(dungeonBossVisible);
    if (refreshBossShadow) {
      view.refreshShadows();
      lastShadowUpdate = now;
    }
    const { x, y, elevation } = locomotion.fieldPosition;
    if (canvas.dataset.fieldPartner !== companion?.id) {
      if (companion) canvas.dataset.fieldPartner = companion.id;
      else delete canvas.dataset.fieldPartner;
    }
    canvas.dataset.fieldTile = locomotion.tile().join(',');
    const ground = elevation * 0.35 + relief(x, y);
    view.frame(now, {
      x,
      z: y,
      y: ground,
      facing: locomotion.heading,
      phase: locomotion.walkPhase,
      moving: locomotion.phase === 'stepping',
    });
  }

  return {
    update,
    setAppearance: view.setAppearance,
    refocus: view.refocus,
    disposeScene: view.disposeScene,
    detach() {
      // Phaser objects belong to the departing scene. Rebuild followers and bosses from live state.
      for (const object of actors.values()) {
        view.scene.remove(object);
        object.skeleton.dispose();
        object.geometry.dispose();
        object.material.dispose();
      }
      actors.clear();
      guideLift = lastFrame = lastShadowUpdate = 0;
    },
  };
}
