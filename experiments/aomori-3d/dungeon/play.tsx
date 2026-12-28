import { render } from 'preact';
import messages from '../../../content/i18n/ja.json';
import hokkaidoBoss from '../../../content/monsters/hokkaido-boss-higuma-daio.json';
import aomoriBoss from '../../../content/monsters/aomori-boss-tsugaru-no-nushi.json';
import iwateBoss from '../../../content/monsters/iwate-boss-konjiki-no-tora.json';
import miyagiBoss from '../../../content/monsters/miyagi-boss-mikazuki-shogun.json';
import akitaBoss from '../../../content/monsters/akita-boss-namahage-ou.json';
import yamagataBoss from '../../../content/monsters/yamagata-boss-juhyo-no-kami.json';
import fukushimaBoss from '../../../content/monsters/fukushima-boss-tsurugajo-no-nushi.json';
import ibarakiBoss from '../../../content/monsters/ibaraki-boss-tsukuba-gama-o.json';
import tochigiBoss from '../../../content/monsters/tochigi-boss-kegon-ryuo.json';
import gunmaBoss from '../../../content/monsters/gunma-boss-gankake-daruma.json';
import saitamaBoss from '../../../content/monsters/saitama-boss-yomatsuri-daio.json';
import chibaBoss from '../../../content/monsters/chiba-boss-shoyu-ryu.json';
import tokyoBoss from '../../../content/monsters/tokyo-boss-mihara-no-nushi.json';
import kanagawaBoss from '../../../content/monsters/kanagawa-boss-yokohama-shishi-oh.json';
import type { DungeonId } from '../../../src/shared/walkDungeons';
import dungeons from '../content/dungeons.json';
import aomori from '../../../content/prefectures/aomori.json';
import { VirtualStick } from '../../../src/ui/field/VirtualStick';
import { format } from '../../../src/ui/i18n';
import { RubyLabel } from '../../../src/ui/RubyLabel';
import { displayText } from '../../../src/ui/ruby';
import controls from '../content/appleTown.json';
import labels from '../content/ja.json';
import { FieldInput, swipeTurn } from '../input';
import { routeFor } from '../regions';
import { createFieldRenderer } from '../renderer';
import { Orbit, Walk, type Point } from '../walk';
import { dungeonPlan } from './plan';
import '../interior/room.css';
import './style.css';

const bosses = {
  hokkaido: hokkaidoBoss,
  aomori: aomoriBoss,
  iwate: iwateBoss,
  miyagi: miyagiBoss,
  akita: akitaBoss,
  yamagata: yamagataBoss,
  fukushima: fukushimaBoss,
  ibaraki: ibarakiBoss,
  tochigi: tochigiBoss,
  gunma: gunmaBoss,
  saitama: saitamaBoss,
  chiba: chibaBoss,
  tokyo: tokyoBoss,
  kanagawa: kanagawaBoss,
};
const inscription =
  aomori.events.find((e) => e.trigger.objectName === 'ev_osorezan')?.dialogue?.[0]?.text ??
  dungeons.aomori.hint;

export function playDungeon(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  id: DungeonId,
  spot: string | null,
) {
  const field = routeFor(id, 'from_dungeon');
  const plan = dungeonPlan(id);
  const boss = bosses[id];
  document.title = canvas.ariaLabel = displayText(dungeons[id].name);
  canvas.dataset.dungeon = id;
  const layer = document.getElementById('ui-layer')!;
  const walk = new Walk(
    spot === 'treasure' ? plan.treasureStart : plan.spawn,
    (_, to) => plan.walkable(to.x, to.z),
    () => 0,
  );
  const orbit = new Orbit();
  const input = new FieldInput(orbit);
  const view = createFieldRenderer(canvas, context, orbit, undefined, undefined, id);
  const dungeon = view.dungeon!;
  dungeon.setBoss(true);
  // The walk demo owns this visit only. The main game handles rewards and saves.
  const opened = new Set<string>();
  let note = '';
  const nearby = (p: Point) => Math.abs(walk.tile.x - p.x) + Math.abs(walk.tile.z - p.z) <= 1;
  function inspect() {
    if (walk.moving) return;
    input.reset();
    const chest = plan.chests.find(nearby);
    if (note) note = '';
    else if (chest) {
      if (opened.has(chest.id)) note = messages.field.chestEmpty;
      else {
        opened.add(chest.id);
        dungeon.setChest(chest.x, chest.z, true);
        note = format(messages.field.chestOpen, { item: chest.item, n: chest.quantity });
      }
    } else if (plan.event && nearby(plan.event)) note = inscription;
    else if (nearby(plan.boss)) note = format(labels.dungeonBoss, { name: boss.name });
    update();
  }
  function update() {
    const chest = plan.chests.find(nearby);
    canvas.dataset.playerTile = walk.tile.x + ',' + walk.tile.z;
    canvas.dataset.opened = String(opened.size);
    render(
      <div class="apple-controls">
        <div class="apple-caption">
          <RubyLabel text={dungeons[id].name} />
        </div>
        <a class="apple-btn apple-leave" href={field}>
          <span aria-hidden="true">↩</span> {controls.exit}
        </a>
        {!note && <VirtualStick label={controls.move} onDirection={input.stick} />}
        {!note && !walk.moving && (chest || (plan.event && nearby(plan.event)) || nearby(plan.boss)) && (
          <button class="apple-btn apple-action" data-chest={chest?.id} onClick={inspect}>
            {chest && !opened.has(chest.id) ? labels.openChest : controls.inspect}
          </button>
        )}
        {note && (
          <button class="apple-message" onClick={inspect}>
            <RubyLabel text={note} />
            <span aria-hidden="true">▼</span>
          </button>
        )}
      </div>,
      layer,
    );
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (!note && input.key(e.code, true)) e.preventDefault();
    else if (note && (e.code === 'Escape' || e.code === 'KeyX')) inspect();
    else if (
      e.code === 'KeyZ' ||
      (['Enter', 'Space'].includes(e.code) && !(e.target instanceof HTMLAnchorElement))
    ) {
      e.preventDefault();
      inspect();
    } else if (e.code === 'KeyQ' || e.code === 'KeyE') orbit.turn(e.code === 'KeyQ' ? -1 : 1);
    else if (e.code === 'KeyR') orbit.home();
  });
  window.addEventListener('keyup', (e) => input.key(e.code, false));
  window.addEventListener('blur', input.reset);
  document.addEventListener('visibilitychange', input.reset);
  let swipe: PointerEvent | undefined;
  canvas.onpointerdown = (e) => {
    if (swipe || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    swipe = e;
  };
  canvas.onpointerup = (e) => {
    if (swipe?.pointerId !== e.pointerId) return;
    const turn = swipeTurn(e.clientX - swipe.clientX, e.clientY - swipe.clientY);
    swipe = undefined;
    if (turn) orbit.turn(turn);
    else if (note) inspect();
  };
  canvas.onlostpointercapture = (e) => {
    if (swipe?.pointerId === e.pointerId) swipe = undefined;
  };
  const { exit } = plan;
  const atExit = () => walk.tile.z === exit.z && walk.tile.x >= exit.x && walk.tile.x < exit.x + exit.width;
  const pose = () => ({ ...walk.position(), moving: walk.moving, phase: walk.phase, facing: walk.facing });
  view.animate((now) => {
    view.frame(now, pose(), (delta) => {
      const old = walk.tile,
        moving = walk.moving;
      if (!note) walk.advance(delta, () => (atExit() ? undefined : input.next()));
      if (old !== walk.tile && atExit()) location.assign(field);
      if (old !== walk.tile || moving !== walk.moving) update();
      return pose();
    });
  });
  update();
}
