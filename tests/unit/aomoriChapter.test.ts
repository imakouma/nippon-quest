import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';
import { settleRegionStoryBattle } from '../../src/scenes/overworld/regionStoryBattle';
import { gameStateSchema } from '../../src/core/state/schema';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import script from '../../content/story/aomori-field-story.json';
import paper from '../../docs/story/PAPER_THEATER_V77.json';
import fieldMap from '../../maps/aomori-field.json';
import townMap from '../../maps/aomori-town.json';
import { createNewGame } from '../../src/core/state/newGame';
import { regionBossFlag, areaTravelCompleted } from '../../src/core/progression/route';
import {
  AOMORI_MUSUBI_LESSON,
  aomoriIzumikoPhase,
  aomoriMusubiPending,
  aomoriPlazaPending,
  aomoriRival,
  completeAomoriIzumiko,
  prepareAomoriRikuRetry,
  setAomoriKodamaruPhase,
  setAomoriRikuResult,
} from '../../src/core/progression/aomoriKodamaru';
import { chooseStoryCompanion, STORY_COMPANION_IDS } from '../../src/core/progression/storyCompanion';
import {
  aomoriChapterBefore,
  aomoriFestivalResult,
  aomoriGateOverride,
  AOMORI_FINAL_BATTLE,
  isAomoriFinalSignAvailable,
  visitAomoriStoryPlace,
} from '../../src/scenes/overworld/aomoriChapter';
import type { GameState } from '../../src/core/state/schema';

beforeAll(() => setDictionary(ja));
afterAll(() => setDictionary({}));

function start() {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.aomori.first-wild'] = 2;
  game.progress.eventsDone.push(regionBossFlag('aomori', 'nebuta'), regionBossFlag('aomori', 'sannai'));
  return setAomoriKodamaruPhase(game, 'departed');
}

it('shows town story signs only while the associated finale activity is available', () => {
  const game = completeAomoriIzumiko(start());
  const visible = () =>
    ['85', '86', '87', 'ending'].filter((id) => isAomoriFinalSignAvailable(game, `story.final.${id}`));
  expect(visible()).toEqual([]);
  game.progress.eventsDone.push(regionBossFlag('aomori', 'oma'));
  expect(visible()).toEqual(['85', '86']);
  game.progress.eventsDone.push('story.aomori.85', 'story.aomori.86');
  expect(visible()).toEqual(['87']);
  game.progress.eventsDone.push('story.aomori.87', AOMORI_FINAL_BATTLE);
  expect(visible()).toEqual(['ending']);
  game.progress.areaSigns.push('aomori');
  expect(visible()).toEqual([]);
});

describe('青森編の進行', () => {
  it('津軽で一時同行し、相棒に有利なリクの組み合わせを確定する', () => {
    const game = start();
    expect(aomoriIzumikoPhase(game)).toBe('rescue');
    const arrived = completeAomoriIzumiko(game);
    expect(aomoriIzumikoPhase(arrived)).toBe('following');
    expect(arrived.party.owned).toHaveLength(0);
    expect(aomoriPlazaPending(arrived)).toBe(true);
    expect(STORY_COMPANION_IDS.map((id) => aomoriRival(chooseStoryCompanion(arrived, id)))).toEqual([
      'iwate-izumiko',
      'iwate-kodamaru',
      'iwate-kagurabi',
    ]);
    const retry = prepareAomoriRikuRetry(arrived);
    expect(retry.inventory['common-musubi-dama']).toBe((arrived.inventory['common-musubi-dama'] ?? 0) + 1);
    expect(prepareAomoriRikuRetry(retry).inventory).toEqual(retry.inventory);
    expect(aomoriMusubiPending(retry)).toBe(true);
    retry.progress.eventsDone.push(AOMORI_MUSUBI_LESSON);
    expect(aomoriMusubiPending(retry)).toBe(false);
  });

  it.each([
    ['hirosaki', 'shirakami'],
    ['shirakami', 'hirosaki'],
  ])('%s → %s の順でも十和田へつながる', (first, second) => {
    const game = completeAomoriIzumiko(start());
    expect(aomoriGateOverride(game, ['sannai', 'hirosaki'])).toBe(false);
    const won = setAomoriRikuResult(game, true);
    expect(aomoriGateOverride(won, ['hirosaki', 'shirakami'])).toBe(true);
    won.progress.eventsDone.push(regionBossFlag('aomori', first));
    expect(aomoriGateOverride(won, ['hirosaki', 'towada'])).toBe(false);
    won.progress.eventsDone.push(regionBossFlag('aomori', second));
    expect(aomoriGateOverride(won, ['hirosaki', 'towada'])).toBe(true);
  });

  it('各地域の看板を逆順で解き、広場の締めくくりの後だけ県をクリアする', async () => {
    let game = setAomoriRikuResult(completeAomoriIzumiko(start()), true);
    const field = {
      gs: () => game,
      setGame: (current: GameState) => {
        game = current;
      },
      talk: vi.fn().mockResolvedValue(undefined),
      choose: vi.fn().mockResolvedValue(0),
    };
    for (const [region, chapter] of Object.entries(script)) {
      if (region === 'final') {
        expect(areaTravelCompleted(game.progress, 'aomori')).toBe(false);
        expect(await aomoriChapterBefore(field, 'final')).toBe(false);
      }
      for (const { id } of [...chapter.activities].reverse()) {
        if (region === 'final' && id === 87) continue;
        if (region === 'final' && id === 87) continue;
        field.choose.mockResolvedValueOnce(id % 2 === 0 ? 1 : 0);
        await visitAomoriStoryPlace(field, `story.${region}.${id}`);
        expect(game.progress.eventsDone).not.toContain(`story.aomori.${id}`);
        field.choose.mockResolvedValueOnce(id % 2);
        await visitAomoriStoryPlace(field, `story.${region}.${id}`);
        expect(game.progress.eventsDone).toContain(`story.aomori.${id}`);
      }
      if (region === 'final') {
        const beforePractice = field.talk.mock.calls.length;
        field.choose.mockResolvedValueOnce(1);
        expect(await visitAomoriStoryPlace(field, 'story.final.87')).toBeUndefined();
        expect(field.talk.mock.lastCall?.[0][0]?.text).toContain('鳴[な]ったら');
        expect(game.progress.eventsDone).not.toContain('story.aomori.87');
        field.choose.mockResolvedValueOnce(2);
        expect(await visitAomoriStoryPlace(field, 'story.final.87')).toBeUndefined();
        expect(field.talk).toHaveBeenCalledTimes(beforePractice + 1);
        expect(await visitAomoriStoryPlace(field, 'story.final.87')).toBe('festival');
        await aomoriFestivalResult(field, 'defeat');
        expect(game.progress.eventsDone).not.toContain('story.aomori.87');
        await aomoriFestivalResult(field, 'victory');
      }
      expect(await aomoriChapterBefore(field, region)).toBe(true);
      game.progress.eventsDone.push(regionBossFlag('aomori', region));
    }
    await visitAomoriStoryPlace(field, 'story.final.ending');
    expect(areaTravelCompleted(game.progress, 'aomori')).toBe(false);
    game.progress.eventsDone.push(AOMORI_FINAL_BATTLE);
    await visitAomoriStoryPlace(field, 'story.final.ending');
    expect(areaTravelCompleted(game.progress, 'aomori')).toBe(true);
    const times = field.talk.mock.calls.length;
    await visitAomoriStoryPlace(field, 'story.final.ending');
    expect(field.talk).toHaveBeenCalledTimes(times);
  });

  it('紙芝居の20〜90ページを拾い、課題の看板がすべてマップにある', () => {
    const scriptedPages = new Set(
      Object.values(script).flatMap((chapter) =>
        [
          ...chapter.arrival,
          ...chapter.before,
          ...chapter.after,
          ...chapter.activities.flatMap(({ scenes }) => scenes),
        ].map(({ id }) => id),
      ),
    );
    expect(scriptedPages).toEqual(new Set(paper.scenes.slice(19, 90).map(({ scene_id }) => scene_id)));
    for (const [region, chapter] of Object.entries(script)) {
      const map = region === 'final' ? townMap : fieldMap;
      const layer = map.layers.find(({ name }) => name === 'objects');
      for (const { id } of chapter.activities) {
        expect(layer?.objects?.filter(({ name }) => name === `story.${region}.${id}`)).toHaveLength(1);
      }
    }
  });
});

it('リク戦の再挑戦用むすび玉でセーブ可能な所持数の上限を超えない', () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.inventory['common-musubi-dama'] = Number.MAX_SAFE_INTEGER;
  const retry = prepareAomoriRikuRetry(game);
  expect(retry.inventory['common-musubi-dama']).toBe(Number.MAX_SAFE_INTEGER);
  expect(gameStateSchema.safeParse(retry).success).toBe(true);
  expect(aomoriMusubiPending(retry)).toBe(true);
});

it.each([0, 1])('地区ボスの核は実際に受け取れたときだけ案内する（空き %s）', (room) => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.inventory['trial-core'] = Number.MAX_SAFE_INTEGER - room;
  const boss = {
    regionId: 'towada',
    region: { name: '十和田' },
    boss: { def: { name: 'ぬし' } },
  } as Parameters<typeof settleRegionStoryBattle>[2];
  const result = settleRegionStoryBattle(game, 'aomori', boss);

  expect(result.state.progress.eventsDone).toContain(regionBossFlag('aomori', 'towada'));
  expect(result.state.inventory['trial-core']).toBe(Number.MAX_SAFE_INTEGER);
  expect(result.lines.some(({ text }) => text.includes('1こ てにいれた'))).toBe(room === 1);
});
