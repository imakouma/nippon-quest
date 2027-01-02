// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { createBattle } from '../../src/core/battle/engine';
import { makeMonster, makeParty } from '../../src/core/battle/factory';
import { heroFromGameState } from '../../src/core/battle/setup';
import { createNewGame } from '../../src/core/state/newGame';
import * as gpu from '../../src/rendering/orchardBattle/renderer';
import * as scenery from '../../src/rendering/orchardBattle/grounds';
import { buildAllyViews, swapPartnerView } from '../../src/scenes/battle/hudViews';
import { mountField } from '../../src/scenes/battle/orchardField';
import { setDictionary } from '../../src/ui/i18n';
import { HudStore } from '../../src/ui/battle/store';
import { loadContent } from '../../src/core/content/loader';

vi.mock('../../src/ui/GameIcon', () => ({ GameIcon: () => null }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('サクラポン戦の仲間交代では表示位置が切り替わるまで控えのHPを保ち、被弾時にだけ減らす', async () => {
  setDictionary({ elements: { hino: 'ヒノ', denki: 'デンキ' } });
  let frame!: FrameRequestCallback;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frame = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.spyOn(performance, 'now').mockReturnValue(0);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(scenery, 'grounds').mockReturnValue([]);
  vi.spyOn(gpu, 'renderer').mockReturnValue({
    upload: () => ({ vao: {}, count: 0 }),
    draw: () => () => [0, 0],
  });

  const index = await loadContent(async (file) => JSON.parse(readFileSync(resolve('content', file), 'utf8')));
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const first = makeMonster(index.monsters.get('iwate-kagurabi')!, 1);
  const next = makeMonster(index.monsters.get('aomori-bunakko')!, 1);
  const enemy = makeMonster(index.monsters.get('aomori-sakurapon')!, 3);
  let state = createBattle(
    { ally: makeParty(heroFromGameState(game, index), [first, next]), enemy, seed: 'swap' },
    index,
  );
  const hud = new HudStore();
  hud.set({ intro: false, menu: 'commands', allies: buildAllyViews(state) });
  expect(hud.get()).not.toHaveProperty('turn');
  expect(hud.get()).not.toHaveProperty('actorId');
  for (const ally of hud.get().allies) {
    for (const key of ['front', 'passive', 'defMult', 'xpRatio']) expect(ally).not.toHaveProperty(key);
  }
  const root = document.createElement('div');
  const field = mountField(root, hud, () => state, index, 'field', vi.fn(), game.player.appearance)!;
  const plates = () =>
    Array.from(root.querySelectorAll('.status.ally, .bench .status')).map((plate) => [
      plate.classList.contains('ally') ? '先発' : '控え',
      plate.getAttribute('aria-label'),
      Number(plate.querySelector('[role="meter"]')?.getAttribute('aria-valuenow')),
    ]);
  const before = [
    ['先発', first.name, first.hp],
    ['控え', next.name, next.hp],
  ];
  const after = (hp: number) => [
    ['先発', next.name, hp],
    ['控え', first.name, first.hp],
  ];
  try {
    expect(plates()).toEqual(before);
    // エンジンは交代と敵の攻撃を先に解決し、HUDはその結果を順番に表示する。
    const damaged = { ...next, hp: next.hp - 5 };
    state = { ...state, ally: { ...state.ally, activeMonsterIndex: 1, monsters: [first, damaged] } };
    hud.set({ menu: 'none' });
    expect.soft(plates()).toEqual(before);

    hud.set({ allies: swapPartnerView(hud.get().allies, state, next.id, next.hp) });
    const swap = field.play({
      t: 'swap',
      actionId: 'turn:1:action:0',
      from: first.id,
      to: next.id,
      toHp: next.hp,
    });
    frame(100);
    expect.soft(plates()).toEqual(before);
    frame(400);
    expect(plates()).toEqual(after(next.hp));
    frame(650);
    await swap;
    expect(plates()).toEqual(after(next.hp));

    hud.set({ allies: buildAllyViews(state) });
    expect(plates()).toEqual(after(damaged.hp));
  } finally {
    field.dispose();
  }
});
