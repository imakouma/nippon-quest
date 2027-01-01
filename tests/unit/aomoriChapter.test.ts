import { settleRegionStoryBattle } from '../../src/scenes/overworld/regionStoryBattle';
import { gameStateSchema } from '../../src/core/state/schema';
import { describe, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';
import script from '../../content/story/aomori-field-story.json';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import paper from '../../docs/story/PAPER_THEATER_V92.json';
import {
  AOMORI_REGIONAL_PAPER_VARIANTS,
  aomoriBranchIllustration,
  aomoriPaperImage,
  aomoriTownPaper,
  isAomoriRegionalPaperVariant,
} from '../../src/scenes/overworld/aomoriPaper';
import {
  aomoriPlaza,
  applyAomoriMusubiResult,
  finishAomoriRival,
} from '../../src/scenes/overworld/aomoriPlaza';
import { aomoriPlazaChallengeArt, aomoriPlazaPartnerArt } from '../../src/scenes/overworld/aomoriPlazaArt';
import { setAomoriKagurabiPhase } from '../../src/core/progression/aomoriKagurabi';
import * as cutsceneFlow from '../../src/scenes/overworld/cutsceneFlow';
import { HOKKAIDO_CHAPTER_COUNTER, runOpeningSequence } from '../../src/scenes/overworld/storyFlow';
import {
  completeKodamaruStory,
  finishAomoriFirstWild,
  kagurabiRescueLines,
  kagurabiVictoryLines,
  kodamaruRescueLines,
} from '../../src/scenes/overworld/aomoriOpeningBattle';
import { izumikoAfter, izumikoApproach } from '../../src/scenes/overworld/aomoriRescueRoute';
import { knowledgeLossPrelude, prologuePreludeLines } from '../../src/scenes/overworld/storyScenes';
import type { DialogueLine } from '../../src/ui/dialogue';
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
import {
  chooseStoryCompanion,
  STORY_COMPANION_EVENT,
  STORY_COMPANION_IDS,
} from '../../src/core/progression/storyCompanion';
import {
  aomoriChapterAfter,
  aomoriChapterBefore,
  aomoriFinalBattleLines,
  aomoriFestivalResult,
  aomoriGateOverride,
  aomoriRegionalDefeat,
  AOMORI_FINAL_BATTLE,
  isAomoriFinalSignAvailable,
  visitAomoriStoryPlace,
} from '../../src/scenes/overworld/aomoriChapter';
import type { GameState } from '../../src/core/state/schema';

function start() {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.aomori.first-wild'] = 2;
  game.progress.eventsDone.push(regionBossFlag('aomori', 'nebuta'), regionBossFlag('aomori', 'sannai'));
  return setAomoriKodamaruPhase(game, 'departed');
}

setDictionary(ja);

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

it.each([
  ['hirosaki', false, 'つぎは 白神', '弘前側の関所'],
  ['shirakami', false, 'つぎは 弘前', '弘前側の関所'],
  ['hirosaki', true, '弘前側の関所', 'つぎは 白神'],
  ['shirakami', true, '弘前側の関所', 'つぎは 弘前'],
])('青森の合流案内は勝利済みの地域に合わせる (%s, %s)', (region, both, wanted, unwanted) => {
  const game = completeAomoriIzumiko(start());
  if (both)
    game.progress.eventsDone.push(regionBossFlag('aomori', region === 'hirosaki' ? 'shirakami' : 'hirosaki'));
  const boss = {
    regionId: region,
    region: { name: region },
    boss: { def: { name: 'ぬし' } },
  } as Parameters<typeof settleRegionStoryBattle>[2];
  const result = settleRegionStoryBattle(game, 'aomori', boss);
  const lines = result.lines
    .map(({ text }) => text)
    .join(' ')
    .replace(/\[[^\]]*\]/g, '');
  expect(result.lines.some(({ text }) => text === ja.field.aomoriTowada.opened)).toBe(both);
  expect(lines).toContain(wanted);
  expect(lines).not.toContain(unwanted);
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

  it('相棒の選択印だけが残ったセーブでも広場で相棒を選び直してリクと戦える', async () => {
    let game = completeAomoriIzumiko(start());
    game.progress.eventsDone.push(STORY_COMPANION_EVENT);
    const field = {
      gs: () => game,
      setGame: vi.fn(),
      talk: vi.fn(async () => {}),
      choose: vi.fn(async () => 0),
      chooseCompanion: vi.fn(async () => {
        game = chooseStoryCompanion(game, 'iwate-kagurabi');
      }),
      refresh: vi.fn(),
      startRival: vi.fn(),
      companionName: (id: string) => id,
      nickname: vi.fn(async () => ''),
    };

    await aomoriPlaza(field);

    expect(field.chooseCompanion).toHaveBeenCalledOnce();
    expect(field.startRival).toHaveBeenCalledWith(expect.objectContaining({ enemyId: aomoriRival(game) }));
    expect(game.progress.eventsDone.filter((flag) => flag === STORY_COMPANION_EVENT)).toHaveLength(1);
  });

  it('選択直後のセーブから広場へ戻ると相棒の確認と初戦の会話を再開する', async () => {
    const game = chooseStoryCompanion(completeAomoriIzumiko(start()), 'iwate-kagurabi');
    const field = {
      gs: () => game,
      setGame: vi.fn(),
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn(async () => 0),
      chooseCompanion: vi.fn(async () => {}),
      refresh: vi.fn(),
      startRival: vi.fn(),
      companionName: () => 'カグラビ',
      nickname: vi.fn(async () => ''),
    };

    await aomoriPlaza(field);

    expect(field.chooseCompanion).not.toHaveBeenCalled();
    expect(field.choose).not.toHaveBeenCalled();
    expect(field.talk).toHaveBeenCalledWith([
      expect.objectContaining({ illustration: aomoriPlazaPartnerArt('iwate-kagurabi') }),
      expect.objectContaining({ illustration: aomoriPlazaPartnerArt('iwate-kagurabi') }),
      expect.objectContaining({ illustration: aomoriPlazaChallengeArt('iwate-kagurabi') }),
    ]);
    expect(field.startRival).toHaveBeenCalledWith(expect.objectContaining({ enemyId: aomoriRival(game) }));
    expect(game.party.owned).toHaveLength(1);
  });

  it('弘前では橋の状態に合う水路の台詞を出し、修理を完了したときだけ記録する', async () => {
    let game = setAomoriRikuResult(
      chooseStoryCompanion(completeAomoriIzumiko(start()), 'iwate-izumiko'),
      true,
    );
    const field = {
      gs: () => game,
      setGame: (current: GameState) => {
        game = current;
      },
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn(async () => 1),
      repairHirosakiBridge: vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true),
    };
    await visitAomoriStoryPlace(field, 'story.hirosaki.9');
    expect(field.talk.mock.lastCall?.[0].map(({ text }) => text)).toEqual([
      ja.field.hirosakiBridge.orchardSuccess,
      ja.field.hirosakiBridge.bridgeNext,
    ]);
    await visitAomoriStoryPlace(field, 'story.hirosaki.11');
    expect(game.progress.eventsDone).not.toContain('story.aomori.11');
    await visitAomoriStoryPlace(field, 'story.hirosaki.11');
    expect(game.progress.eventsDone).toContain('story.aomori.11');
    expect(field.talk.mock.lastCall?.[0][0]).toMatchObject({
      text: ja.field.hirosakiBridge.bridgeAfter,
      illustration: aomoriBranchIllustration(11, game),
    });

    game.progress.eventsDone = game.progress.eventsDone.filter((flag) => flag !== 'story.aomori.9');
    await visitAomoriStoryPlace(field, 'story.hirosaki.9');
    expect(field.talk.mock.lastCall?.[0].map(({ text }) => text)).toEqual([
      ja.field.hirosakiBridge.orchardSuccess,
      ja.field.hirosakiBridge.alreadyRepaired,
    ]);
  });

  it.each([true, false])('案内台では暗門の完了状態に合う台詞だけを出す (%s)', async (forestDone) => {
    let game = completeAomoriIzumiko(start());
    game.progress.eventsDone.push('story.aomori.28');
    if (forestDone) game.progress.eventsDone.push('story.aomori.30');
    const field = {
      gs: () => game,
      setGame: (state: GameState) => {
        game = state;
      },
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn(async () => 1),
    };
    await visitAomoriStoryPlace(field, 'story.shirakami.13');
    const lines = field.talk.mock.calls.flatMap(([lines]) => lines);
    expect(lines.some(({ text }) => text.includes('暗門からも、灯りが 見えた'))).toBe(forestDone);
    expect(lines.some(({ text }) => text.includes('暗門の ほうは まだ 暗い'))).toBe(!forestDone);
    expect(game.progress.eventsDone).toContain('story.aomori.13');
    await aomoriRegionalDefeat(field, 'shirakami');
    expect(field.talk.mock.lastCall?.[0][0]?.text).toBe(ja.field.shirakamiForest.defeat);
  });

  it.each([0, 1])('西目屋の木工小屋ではりんごの所持に応じて台詞を出す (%s)', async (appleCount) => {
    let game = completeAomoriIzumiko(start());
    game.inventory['aomori-ringo'] = appleCount;
    const field = {
      gs: () => game,
      setGame: (state: GameState) => {
        game = state;
      },
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn(async () => 0),
    };
    await visitAomoriStoryPlace(field, 'story.shirakami.28');
    const lines = field.talk.mock.calls.flatMap(([lines]) => lines);
    expect(lines.some(({ text }) => text.includes('りんごを 持ってきた'))).toBe(appleCount > 0);
    expect(game.progress.eventsDone).toContain('story.aomori.28');
    expect(game.progress.eventsDone).not.toContain('story.aomori.13');
    expect(lines.some(({ text }) => text.includes('横の小窓'))).toBe(false);
  });

  it.each([true, false])('桜守の会話を正解の前後とりんご園の訪問状態で切り替える (%s)', async (visited) => {
    const game = completeAomoriIzumiko(start());
    if (visited) game.progress.eventsDone.push('story.aomori.9');
    const field = {
      gs: () => game,
      setGame: vi.fn(),
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn(async (_lines: DialogueLine[], _choices: string[]) => 0),
    };
    await visitAomoriStoryPlace(field, 'story.hirosaki.32');
    expect(field.talk.mock.invocationCallOrder[0]).toBeLessThan(field.choose.mock.invocationCallOrder[0]!);
    const after = field.talk.mock.lastCall![0].map(({ text }) => text).join(' ');
    expect(after.includes('園で 見た')).toBe(visited);
    expect(after.includes('りんご園でも')).toBe(!visited);

    game.progress.eventsDone.push('story.aomori.9', 'story.aomori.11', 'story.aomori.32');
    await aomoriChapterBefore(field, 'hirosaki');
    expect(field.choose.mock.lastCall![0].map(({ text }) => text).join(' ')).not.toContain('ひと休');
    await aomoriRegionalDefeat(field, 'hirosaki');
    expect(field.talk.mock.lastCall![0][0]?.text).toBe(ja.field.hirosakiSakura.defeat);
  });

  it.each(STORY_COMPANION_IDS)('%s で各地域の看板を解き、見送り後に県をクリアする', async (partner) => {
    let game = setAomoriRikuResult(chooseStoryCompanion(completeAomoriIzumiko(start()), partner), true);
    const field = {
      gs: () => game,
      setGame: (current: GameState) => {
        game = current;
      },
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn<(lines: DialogueLine[], choices: string[]) => Promise<number>>().mockResolvedValue(0),
    };
    for (const [region, chapter] of Object.entries(script)) {
      if (region === 'final') {
        expect(areaTravelCompleted(game.progress, 'aomori')).toBe(false);
        expect(await aomoriChapterBefore(field, 'final')).toBe(false);
        await visitAomoriStoryPlace(field, 'story.final.86');
        expect(game.progress.eventsDone).not.toContain('story.aomori.86');
        expect(field.talk.mock.lastCall?.[0][0]?.text).toContain('作業小屋');
      }
      for (const { id } of ['final', 'shirakami'].includes(region)
        ? chapter.activities
        : [...chapter.activities].reverse()) {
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
        for (const [lines] of field.choose.mock.calls.slice(-2)) {
          expect(lines.at(-1)?.illustration).toBe(aomoriBranchIllustration(87, game));
        }
        await aomoriFestivalResult(field, 'defeat');
        expect(game.progress.eventsDone).not.toContain('story.aomori.87');
        await aomoriFestivalResult(field, 'victory');
      }
      expect(await aomoriChapterBefore(field, region)).toBe(true);
      game.progress.eventsDone.push(regionBossFlag('aomori', region));
      if (region !== 'final') await field.talk(aomoriChapterAfter(game, region) ?? []);
      if (region === 'towada') await visitAomoriStoryPlace(field, 'story.towada.47');
    }
    await visitAomoriStoryPlace(field, 'story.final.ending');
    expect(areaTravelCompleted(game.progress, 'aomori')).toBe(false);
    expect(
      aomoriFinalBattleLines(game)
        .map(({ text }) => text)
        .join(''),
    ).not.toMatch(/もう 通れる|道.*開/);
    await field.talk(aomoriFinalBattleLines(game));
    game.progress.eventsDone.push(AOMORI_FINAL_BATTLE);
    const travelStates: boolean[] = [];
    field.talk.mockImplementation(async () => {
      travelStates.push(areaTravelCompleted(game.progress, 'aomori'));
    });
    await visitAomoriStoryPlace(field, 'story.final.ending');
    expect(areaTravelCompleted(game.progress, 'aomori')).toBe(true);
    expect(travelStates).toEqual([false, false, true]);
    expect(field.talk.mock.lastCall?.[0][0]?.text).toContain('岩手');
    expect(field.talk.mock.lastCall?.[0][1]?.text).toContain('2こ てにいれた');
    expect(game.inventory['trial-core']).toBe(2);
    expect(
      field.talk.mock.calls
        .flatMap(([lines]) => lines)
        .some(
          ({ text, illustration }) =>
            text.includes('娘[むすめ]なら') && illustration === aomoriBranchIllustration(84, game),
        ),
    ).toBe(true);
    const times = field.talk.mock.calls.length;
    await visitAomoriStoryPlace(field, 'story.final.ending');
    expect(field.talk).toHaveBeenCalledTimes(times);
    const illustrations = new Set(
      [...field.talk.mock.calls, ...field.choose.mock.calls].flatMap(([lines]) =>
        lines.flatMap(({ illustration }) => (illustration ? [illustration] : [])),
      ),
    );
    expect(illustrations).toEqual(
      new Set(
        paper.scenes
          .slice(21, 94)
          .map(({ scene_id }) =>
            isAomoriRegionalPaperVariant(scene_id) || scene_id === 184 || scene_id === 89 || scene_id === 90
              ? aomoriBranchIllustration(scene_id, game)
              : aomoriPaperImage(scene_id),
          ),
      ),
    );
  });

  it.each(STORY_COMPANION_IDS)('%s でリク戦の勝利・敗北・任意加入を出し分ける', async (partner) => {
    let game = completeAomoriIzumiko(start());
    const seen: string[] = [];
    const dialogue: DialogueLine[] = [];
    const show = async (lines: DialogueLine[]) => {
      dialogue.push(...lines);
      for (const line of lines) if (line.illustration) seen.push(line.illustration);
    };
    const field = {
      gs: () => game,
      setGame: (current: GameState) => {
        game = current;
      },
      talk: show,
      choose: async (lines: DialogueLine[]) => {
        await show(lines);
        return 0;
      },
      chooseCompanion: async () => {
        game = chooseStoryCompanion(game, partner);
      },
      refresh: vi.fn(),
      startRival: vi.fn(),
      companionName: (id: string) => id,
      nickname: vi.fn(async () => 'りん'),
    };
    const context = {
      id: 'wild',
      battle: { enemyId: 'aomori-ringoron', level: 1, zone: 'field' },
      source: { type: 'random' },
    } as const;

    await aomoriPlaza(field);
    expect(field.startRival).toHaveBeenCalledWith(expect.objectContaining({ enemyId: aomoriRival(game) }));
    expect(new Set(seen.splice(0))).toEqual(
      new Set([aomoriPaperImage(23), aomoriPlazaPartnerArt(partner), aomoriPlazaChallengeArt(partner)]),
    );
    expect(
      dialogue.some(
        ({ illustration, text }) => illustration === aomoriPaperImage(23) && text.includes('見聞帳'),
      ),
    ).toBe(true);
    const beforeResult = structuredClone(game);

    await expect(
      finishAomoriRival(
        {
          ...field,
          talk: async () => {
            throw new Error('interrupted');
          },
        },
        true,
      ),
    ).rejects.toThrow('interrupted');
    expect(aomoriPlazaPending(game)).toBe(true);

    await finishAomoriRival(
      {
        ...field,
        talk: async (lines) => {
          expect(aomoriPlazaPending(game)).toBe(true);
          await show(lines);
          game = { ...game, player: { ...game.player, gold: game.player.gold + 1 } };
        },
      },
      true,
    );
    expect(new Set(seen.splice(0))).toEqual(new Set([aomoriBranchIllustration(26, game)]));
    expect(aomoriPlazaPending(game)).toBe(false);
    expect(game.player.gold).toBe(beforeResult.player.gold + 1);
    await finishAomoriRival(field, true);
    expect(seen).toEqual([]);

    game = beforeResult;
    await finishAomoriRival(field, false);
    const partnerName = {
      'iwate-kagurabi': 'カグラビ',
      'iwate-kodamaru': 'コダマル',
      'iwate-izumiko': 'イズミコ',
    }[partner];
    expect(
      dialogue.find(({ illustration }) => illustration === aomoriBranchIllustration(24, game))?.text,
    ).toContain(partnerName);
    expect(new Set(seen.splice(0))).toEqual(
      new Set([aomoriBranchIllustration(24, game), aomoriBranchIllustration(7, game)]),
    );
    await applyAomoriMusubiResult(field, 'aomori', context, 'victory');
    expect(seen).toHaveLength(0);
    await aomoriPlaza(field);
    expect(new Set(seen.splice(0))).toEqual(new Set([aomoriBranchIllustration(8, game)]));
    expect(dialogue.at(-1)?.text).toBe(ja.field.aomoriRoute.rikuRematch);

    game.party.owned.push({ uid: 'wild', monsterId: 'aomori-ringoron', level: 1, xp: 0, levelCap: 10 });
    field.nickname.mockImplementationOnce(async () => {
      expect(aomoriMusubiPending(game)).toBe(true);
      expect(game.party.owned.at(-1)?.nickname).toBeUndefined();
      return 'りん';
    });
    await applyAomoriMusubiResult(field, 'aomori', context, 'recruited');
    expect(new Set(seen.splice(0))).toEqual(new Set([aomoriBranchIllustration(25, game, 'aomori-ringoron')]));
    expect(game.party.owned.at(-1)?.nickname).toBe('りん');
    expect(
      dialogue
        .filter(({ illustration }) => illustration === aomoriBranchIllustration(25, game, 'aomori-ringoron'))
        .map(({ text }) => text),
    ).toEqual([
      ja.field.aomoriRoute.meetNewAlly,
      ja.field.aomoriRoute.chooseRecruitName,
      ja.field.aomoriRoute.afterNickname.replace('{name}', 'りん'),
    ]);
    await aomoriPlaza(field);
    expect(new Set(seen.splice(0))).toEqual(new Set([aomoriBranchIllustration(8, game, 'aomori-ringoron')]));
    await applyAomoriMusubiResult(field, 'aomori', context, 'recruited');
    expect(field.nickname).toHaveBeenCalledTimes(1);
  });

  it('序盤の導入・救援・一時同行で該当する絵を出す', async () => {
    const seen = knowledgeLossPrelude().map(({ image }) => image);
    const talk = async (lines: DialogueLine[]) => {
      for (const line of lines) if (line.illustration) seen.push(line.illustration);
    };
    let game = createNewGame({ name: 'ハル', grade: 1 });
    game.progress.counters['story.aomori.first-wild'] = 1;
    await finishAomoriFirstWild('victory', {
      gs: () => game,
      setGame: (next) => {
        game = next;
      },
      talk,
    });
    for (const lines of [
      prologuePreludeLines(),
      kagurabiRescueLines(),
      kagurabiVictoryLines(),
      kodamaruRescueLines(),
      izumikoApproach(),
      izumikoAfter(),
    ])
      await talk(lines);
    await completeKodamaruStory({ talk, choose: async () => 0 });
    expect(new Set(seen)).toEqual(new Set([16, 17, 18, 19, 1, 2, 20, 3, 21, 22, 4].map(aomoriPaperImage)));
  });

  it('序盤の町で職人の娘との出会い、見聞帳の約束の順に一度だけ絵と会話が出る', async () => {
    let game = setAomoriKagurabiPhase(start(), 'following');
    game.progress.counters['story.town.aomori'] = 1;
    const talk = vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined);
    const options = {
      game,
      mapKey: 'aomori-town',
      root: {} as HTMLElement,
      getGame: () => game,
      setGame: (next: GameState) => {
        game = next;
      },
      talk,
      afterCutscene: vi.fn(),
    };
    await runOpeningSequence(options);
    await runOpeningSequence({ ...options, game });
    expect(talk.mock.calls.map(([lines]) => lines)).toEqual([aomoriTownPaper()]);
    expect(new Set(aomoriTownPaper().map((line) => line.illustration))).toEqual(
      new Set([181, 182].map(aomoriPaperImage)),
    );
  });

  it('相棒を選んだ後の全73地域場面に相棒別の場面絵がある', () => {
    expect(new Set([...AOMORI_REGIONAL_PAPER_VARIANTS, 184, 89, 90])).toEqual(
      new Set(paper.scenes.slice(21, 94).map(({ scene_id }) => scene_id)),
    );
  });

  it.each(STORY_COMPANION_IDS)('%s の分岐で参照する画像ファイルが揃っている', (partner) => {
    const game = chooseStoryCompanion(start(), partner);
    const images = [
      aomoriBranchIllustration(6, game),
      aomoriBranchIllustration(7, game),
      aomoriBranchIllustration(8, game),
      aomoriBranchIllustration(24, game),
      aomoriBranchIllustration(26, game),
      aomoriBranchIllustration(89, game),
      aomoriBranchIllustration(90, game),
      aomoriBranchIllustration(184, game),
      ...AOMORI_REGIONAL_PAPER_VARIANTS.map((id) => aomoriBranchIllustration(id, game)),
      ...['aomori-ringoron', 'aomori-nebutan', 'aomori-magurodo'].map((id) =>
        aomoriBranchIllustration(8, game, id),
      ),
      ...['aomori-ringoron', 'aomori-nebutan', 'aomori-magurodo'].map((id) =>
        aomoriBranchIllustration(25, game, id),
      ),
    ];
    expect(new Set(images).size).toBe(AOMORI_REGIONAL_PAPER_VARIANTS.length + 14);
    for (const path of images) {
      const art = readFileSync(new URL('../../public/' + path.replace(/^\//, ''), import.meta.url));
      expect(art.subarray(8, 12).toString()).toBe('WEBP');
    }
  });

  it('公開資料室の青森94場面と照合し、3Dで相棒を選ぶ場面の原画だけは配信しない', () => {
    for (const { scene_id, image } of paper.scenes.slice(0, 94)) {
      const url = new URL('../../public/' + aomoriPaperImage(scene_id).replace(/^\//, ''), import.meta.url);
      if (scene_id === 5) expect(existsSync(url)).toBe(false);
      const asset = readFileSync(
        scene_id === 5 ? new URL('../../docs/story/scene-05.webp', import.meta.url) : url,
      );
      expect(createHash('sha256').update(asset).digest('hex'), String(scene_id)).toBe(image.sha256);
    }
  });

  it('紙芝居の既存71場面を拾い、課題の看板がすべてマップにある', () => {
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
    expect(scriptedPages).toEqual(
      new Set(
        paper.scenes
          .slice(21, 94)
          .filter(({ scene_id }) => scene_id < 181)
          .map(({ scene_id }) => scene_id),
      ),
    );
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

it('地方到着の紙芝居を見終えてから完了を最新のセーブに記録する', async () => {
  let game = start();
  game.progress.islandsCleared = ['tohoku'];
  const setGame = vi.fn((next: GameState) => {
    game = next;
  });
  const present = vi.spyOn(cutsceneFlow, 'presentCutscene').mockImplementationOnce(async () => {
    expect(setGame).not.toHaveBeenCalled();
    expect(game.progress.counters[HOKKAIDO_CHAPTER_COUNTER]).toBeUndefined();
    game = {
      ...game,
      progress: { ...game.progress, counters: { ...game.progress.counters, 'visit:hokkaido-field': 1 } },
    };
  });
  try {
    await runOpeningSequence({
      game,
      mapKey: 'hokkaido-field',
      root: {} as HTMLElement,
      getGame: () => game,
      setGame,
      talk: vi.fn(),
      afterCutscene: vi.fn(),
    });
    expect(present).toHaveBeenCalledOnce();
    expect(game.progress.counters[HOKKAIDO_CHAPTER_COUNTER]).toBe(1);
    expect(game.progress.counters['visit:hokkaido-field']).toBe(1);
  } finally {
    present.mockRestore();
  }
});

it('shows the Towada wooden map with the quiz and explains the geography after the answer', async () => {
  let game = completeAomoriIzumiko(start());
  const field = {
    gs: () => game,
    setGame: (next: GameState) => {
      game = next;
    },
    talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
    choose: vi.fn(async (_lines: DialogueLine[], _answers: string[]) => 0),
  };
  await visitAomoriStoryPlace(field, 'story.towada.40');
  const [lines, answers] = field.choose.mock.calls[0]!;
  expect(lines.at(-1)?.illustration).toMatch(/40(?:-\w+)?\.webp$/);
  expect(answers[0]).toBe('半島');
  expect(field.talk.mock.calls.at(-1)?.[0]).toEqual(
    expect.arrayContaining([expect.objectContaining({ text: expect.stringContaining('中湖') })]),
  );
  expect(game.progress.eventsDone).toContain('story.aomori.40');
});

it('shows the growth cards and the keeper question before the Himemasu answer', async () => {
  let game = completeAomoriIzumiko(start());
  const field = {
    gs: () => game,
    setGame: (next: GameState) => {
      game = next;
    },
    talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
    choose: vi.fn(async (_lines: DialogueLine[], _answers: string[]) => 1),
  };
  await visitAomoriStoryPlace(field, 'story.towada.41');
  const [lines, answers] = field.choose.mock.calls[0]!;
  expect(lines[0]?.text).toContain('その 次は');
  expect(lines.at(-1)?.illustration).toMatch(/41(?:-\w+)?\.webp$/);
  expect(answers[1]).toBe('小さな 魚');
  const after = field.talk.mock.calls
    .at(-1)?.[0]
    .map(({ text }) => text)
    .join(' ');
  expect(after).toContain('世話を してきた 人たち');
  expect(after).not.toContain('その 次は');
  expect(game.progress.eventsDone).toContain('story.aomori.41');
});

it('shows the youth and dragon before asking about the legend', async () => {
  let game = completeAomoriIzumiko(start());
  const field = {
    gs: () => game,
    setGame: (next: GameState) => {
      game = next;
    },
    talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
    choose: vi.fn(async (_lines: DialogueLine[], _answers: string[]) => 0),
  };
  await visitAomoriStoryPlace(field, 'story.towada.42');
  const [lines] = field.choose.mock.calls[0]!;
  expect(lines[0]?.text).toContain('べつべつの 人だったかな');
  expect(lines.at(-1)?.illustration).toMatch(/42(?:-\w+)?\.webp$/);
  const after = field.talk.mock.calls
    .at(-1)?.[0]
    .map(({ text }) => text)
    .join(' ');
  expect(after).toContain('若者の 名は 八郎太郎');
  expect(after).not.toContain('べつべつの 人だったかな');
  expect(game.progress.eventsDone).toContain('story.aomori.42');
});

it.each([0, 1])(
  'reveals Hachiro after the ripple and signals only after accepting (%s)',
  async (selected) => {
    const game = completeAomoriIzumiko(start());
    game.progress.eventsDone.push(...[39, 40, 41, 42].map((id) => `story.aomori.${id}`));
    const field = {
      gs: () => game,
      setGame: vi.fn(),
      talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
      choose: vi.fn(async (_lines: DialogueLine[], _answers: string[]) => selected),
    };
    expect(await aomoriChapterBefore(field, 'towada')).toBe(selected === 0);
    expect(field.talk.mock.calls[0]?.[0].at(-1)?.text).toContain('湖の 水が ゆれた');
    expect(field.talk.mock.calls[0]?.[0].every(({ illustration }) => !illustration)).toBe(true);
    expect(field.talk.mock.calls[1]?.[0][0]?.illustration).toMatch(/43(?:-\w+)?\.webp$/);
    expect(field.choose.mock.calls[0]?.[0].every(({ illustration }) => !illustration?.includes('/45'))).toBe(
      true,
    );
    expect(field.talk).toHaveBeenCalledTimes(selected === 0 ? 3 : 2);
    if (selected === 0) {
      expect(field.talk.mock.calls[2]?.[0][0]?.illustration).toMatch(/45(?:-\w+)?\.webp$/);
      expect(field.talk.mock.invocationCallOrder[2]!).toBeGreaterThan(
        field.choose.mock.invocationCallOrder[0]!,
      );
    }
  },
);

it('plays page 47 only on arrival at Nenokuchi after the boss, once', async () => {
  let game = completeAomoriIzumiko(start());
  const field = {
    gs: () => game,
    setGame: (next: GameState) => {
      game = next;
    },
    talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
    choose: vi.fn(async () => 0),
  };
  await visitAomoriStoryPlace(field, 'story.towada.47');
  expect(field.talk).not.toHaveBeenCalled();
  game.progress.eventsDone.push('regionboss.aomori.towada');
  expect(
    aomoriChapterAfter(game, 'towada')
      ?.map(({ illustration }) => illustration)
      .join(),
  ).not.toContain('/47');
  await visitAomoriStoryPlace(field, 'story.towada.47');
  await visitAomoriStoryPlace(field, 'story.towada.47');
  expect(field.talk).toHaveBeenCalledOnce();
  expect(field.talk.mock.calls[0]?.[0]).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        text: expect.stringContaining('ここが 子ノ口'),
        illustration: expect.stringMatching(/47(?:-\w+)?\.webp$/),
      }),
    ]),
  );
});

it('shows the model and asks about the waterfall before the answer', async () => {
  let game = completeAomoriIzumiko(start());
  const field = {
    gs: () => game,
    setGame: (next: GameState) => {
      game = next;
    },
    talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
    choose: vi.fn(async (_lines: DialogueLine[], _answers: string[]) => 1),
  };
  await visitAomoriStoryPlace(field, 'story.oirase.49');
  const [lines, answers] = field.choose.mock.calls[0]!;
  expect(lines[0]?.text).toContain('横の 沢から');
  expect(lines.at(-1)?.illustration).toMatch(/49(?:-\w+)?\.webp$/);
  expect(answers[1]).toBe('湖から 渓流へ');
  expect(
    field.talk.mock.calls
      .at(-1)?.[0]
      .map(({ text }) => text)
      .join(' '),
  ).toContain('川の とちゅう');
  expect(game.progress.eventsDone).toContain('story.aomori.49');
});

it('shows the fallen log with the question and explains where moss grows after the answer', async () => {
  let game = completeAomoriIzumiko(start());
  const field = {
    gs: () => game,
    setGame: (next: GameState) => {
      game = next;
    },
    talk: vi.fn<(lines: DialogueLine[]) => Promise<void>>().mockResolvedValue(undefined),
    choose: vi.fn(async (_lines: DialogueLine[], _answers: string[]) => 0),
  };
  await visitAomoriStoryPlace(field, 'story.oirase.50');
  const [lines, answers] = field.choose.mock.calls[0]!;
  expect(lines[0]?.text).toContain('その 木にも');
  expect(lines.at(-1)?.illustration).toMatch(/50(?:-\w+)?\.webp$/);
  expect(answers[0]).toBe('そのまま 見くらべる');
  const after = field.talk.mock.calls
    .at(-1)?.[0]
    .map(({ text }) => text)
    .join(' ');
  expect(after).toContain('コケは そだつ');
  expect(after).not.toContain('その 木にも');
  expect(game.progress.eventsDone).toContain('story.aomori.50');
});
