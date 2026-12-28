import Phaser from 'phaser';
import { ELEVATION_UNIT_PX, FIELD_ELEVATION_DATA_KEY } from '../../core/world/terrainElevation';
import type { createBossPortraitRenderer } from '../../rendering/aomoriAvatar/fieldBossPortrait';
import type { PlayerLocomotionController } from './playerLocomotionController';

type Actor = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
type Painter = NonNullable<ReturnType<typeof createBossPortraitRenderer>>;
interface BossView {
  portrait: NonNullable<ReturnType<Painter['create']>>;
  image: Phaser.GameObjects.Image;
  texture: Phaser.Textures.CanvasTexture;
}

let nextTextureId = 0;

/** Draw the same animated meshes as the Three field, with Phaser's map depth and ground projection. */
export function attachFieldBossModels(
  scene: Phaser.Scene,
  player: Pick<PlayerLocomotionController, 'fieldPosition'>,
  tile: number,
  hidden: () => boolean,
) {
  const { ADDED_TO_SCENE, REMOVED_FROM_SCENE, POST_UPDATE, PRE_RENDER, RENDER, SHUTDOWN } =
    Phaser.Scenes.Events;
  const pending = new Set<Actor>();
  const candidates = new Map<Actor, string>();
  const views = new Map<Actor, BossView>();
  const unsupported = new Set<string>();
  const hiddenActors: Actor[] = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let painter: Painter | undefined;
  let loading = false;
  let closed = false;
  let last = -Infinity;
  let previousX = NaN;
  let previousZ = NaN;
  let turningUntil = 0;

  // Phaser adds the object before the caller can tag it. Read its boss ID on the next update.
  function added(object: Phaser.GameObjects.GameObject) {
    if (object instanceof Phaser.GameObjects.Image || object instanceof Phaser.GameObjects.Sprite)
      pending.add(object);
  }
  function removed(object: Phaser.GameObjects.GameObject) {
    if (!(object instanceof Phaser.GameObjects.Image || object instanceof Phaser.GameObjects.Sprite)) return;
    pending.delete(object);
    candidates.delete(object);
    const view = views.get(object);
    if (view) remove(object, view);
  }
  function remove(actor: Actor, view: BossView) {
    views.delete(actor);
    view.image.destroy();
    scene.textures.remove(view.texture.key);
    view.portrait.dispose();
  }
  function update(now: number) {
    if (hidden() || scene.game.canvas.dataset.inputReady !== 'true') return;
    const { x, y } = player.fieldPosition;
    if (x !== previousX || y !== previousZ) {
      previousX = x;
      previousZ = y;
      turningUntil = now + 500;
    }
    // Update every scene frame as Haru moves and while a boss is finishing its turn.
    if (now > turningUntil && now - last < 1000 / 30 - 1) return;
    const delta = Math.min(now - last, 160);
    last = now;
    const viewport = scene.cameras.main.worldView;
    const near = (actor: Actor) =>
      Math.abs(actor.x - (x + 0.5) * tile) <= viewport.width / 2 + 4 * tile &&
      Math.abs(actor.y - (y + 0.5) * tile) <= viewport.height / 2 + 4 * tile;
    if (painter?.lost()) {
      stop();
      return;
    }
    for (const [actor, view] of views) {
      if (!actor.active || !actor.visible || !near(actor)) remove(actor, view);
    }
    for (const actor of pending) {
      const id: unknown = actor.data?.get('fieldBossId');
      if (typeof id === 'string') candidates.set(actor, id);
    }
    pending.clear();
    for (const [actor, id] of candidates) {
      if (unsupported.has(id)) continue;
      if (!actor.active || !actor.visible || !near(actor)) continue;
      if (!painter) {
        if (!loading) {
          loading = true;
          void import('../../rendering/aomoriAvatar/fieldBossPortrait')
            .then(({ createBossPortraitRenderer }) => {
              if (closed) return;
              painter = createBossPortraitRenderer();
              if (!painter) stop();
            })
            .catch(unavailable);
        }
        return;
      }
      let view = views.get(actor);
      if (!view) {
        const portrait = painter.create(id);
        if (!portrait) {
          unsupported.add(id);
          continue;
        }
        const texture = scene.textures.createCanvas(
          'field-boss-model-' + ++nextTextureId,
          painter.size,
          painter.size,
        );
        if (!texture) {
          portrait.dispose();
          continue;
        }
        const image = scene.add.image(actor.x, actor.y, texture.key);
        image.setOrigin(0.5, portrait.feet).setDisplaySize(tile * 2.7, tile * 2.7);
        view = { portrait, image, texture };
        views.set(actor, view);
      }
      const dx = x - Math.floor(actor.x / tile);
      const elevation = Number(actor.data?.get(FIELD_ELEVATION_DATA_KEY) ?? 0);
      const dz = y - Math.floor((actor.y + elevation * ELEVATION_UNIT_PX) / tile);
      view.portrait.draw(
        view.texture.context,
        now,
        delta,
        dx || dz ? Math.atan2(dx, dz) : undefined,
        reduced.matches,
      );
      view.texture.refresh();
      view.image.setPosition(actor.x, actor.y).setDepth(actor.depth);
      if (actor.data?.has(FIELD_ELEVATION_DATA_KEY)) view.image.setData(FIELD_ELEVATION_DATA_KEY, elevation);
    }
  }

  // Hide only for this draw. The original actor still owns interaction, animation and texture replacement.
  function beforeRender() {
    for (const [actor, view] of views) {
      view.image.setVisible(actor.visible && actor.active).setAlpha(actor.alpha);
      if (view.image.visible) {
        actor.setVisible(false);
        hiddenActors.push(actor);
      }
    }
  }
  function afterRender() {
    for (const actor of hiddenActors) actor.setVisible(true);
    hiddenActors.length = 0;
  }
  function unavailable(error: unknown) {
    stop();
    console.warn('[field] 3D boss unavailable', error);
  }
  function drawFrame(now: number) {
    try {
      update(now);
    } catch (error) {
      unavailable(error);
    }
  }
  scene.children.list.forEach(added);
  scene.events.on(ADDED_TO_SCENE, added);
  scene.events.on(REMOVED_FROM_SCENE, removed);
  scene.events.on(POST_UPDATE, drawFrame);
  scene.events.on(PRE_RENDER, beforeRender);
  scene.events.on(RENDER, afterRender);
  scene.events.once(SHUTDOWN, stop);
  function stop() {
    if (closed) return;
    closed = true;
    afterRender();
    scene.events.off(SHUTDOWN, stop);
    scene.events.off(ADDED_TO_SCENE, added);
    scene.events.off(REMOVED_FROM_SCENE, removed);
    scene.events.off(POST_UPDATE, drawFrame);
    scene.events.off(PRE_RENDER, beforeRender);
    scene.events.off(RENDER, afterRender);
    for (const [actor, view] of views) remove(actor, view);
    painter?.dispose();
  }
}
