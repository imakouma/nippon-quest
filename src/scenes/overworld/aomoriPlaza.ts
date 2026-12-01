import { finishAomoriFirstWild } from './aomoriOpeningBattle';
import { aomoriFestivalResult } from './aomoriChapter';
import { h, render } from 'preact';
import { StoryNamePrompt } from '../../ui/cutscene/StoryNamePrompt';
import { markDone } from '../../core/progression/eventReward';
import type { BattleEndPayload } from '../battle/contracts';
import type { EncounterContext } from './encounterLifecycle';
import {
  aomoriMusubiPending,
  AOMORI_MUSUBI_LESSON,
  aomoriPlazaPending,
  aomoriRival,
  prepareAomoriRikuRetry,
  setAomoriRikuResult,
} from '../../core/progression/aomoriKodamaru';
import { hasStoryCompanion } from '../../core/progression/storyCompanion';
import type { BattleSceneData } from '../battle/contracts';
import type { AomoriStoryField } from './aomoriChapter';

interface PlazaField extends AomoriStoryField {
  chooseCompanion(): Promise<void>;
  startRival(data: BattleSceneData): void;
  refresh(): void;
  nickname(uid: string, def: string): Promise<string>;
}

export async function aomoriPlaza(field: PlazaField): Promise<void> {
  const game = field.gs();
  if (!game || !aomoriPlazaPending(game)) return;
  if (!hasStoryCompanion(game)) {
    await field.talk([
      { speaker: 'カナエ', text: '三つの 土地で 出会った 子たちが、広場に 先に 来てる。' },
      { speaker: 'シオリ', text: '土地に 知っていたことが 戻ったね。わたしは この町を おだやかに したい。' },
      { speaker: 'リク', text: 'おれは 先の 土地を 見に 行く。まだ 知らないこと、いっぱい ありそうだ！' },
      { speaker: 'カナエ', text: 'ここまでを 思い出して。きみが いっしょに 旅を したいのは、どの 子？' },
    ]);
    await field.chooseCompanion();
    if (!aomoriRival(field.gs() ?? game)) return;
    await field.talk([
      { text: 'のこった 二体は、シオリと リクの そばに、自分から かけよった。' },
      {
        speaker: 'リク',
        text: 'きみと その 相棒で、もう 一回 やってみたいことが ある。今すぐ、勝負しよう！',
      },
    ]);
  } else if (
    (await field.choose(
      [{ speaker: 'リク', text: '準備は いいか？ 相棒と また 勝負しよう！' }],
      ['もう一度 たたかう', 'まだ 準備する'],
    )) !== 0
  )
    return;

  const enemyId = aomoriRival(field.gs() ?? game);
  if (enemyId) field.startRival({ enemyId, level: 4, zone: 'field', isBoss: true });
}

export async function finishAomoriRival(field: PlazaField, won: boolean): Promise<void> {
  const game = field.gs();
  if (!game || !aomoriPlazaPending(game)) return;
  const firstLoss = !game.progress.counters['story.aomori.riku'];
  const recommendation =
    aomoriRival(game) === 'iwate-kagurabi'
      ? '水の 算数'
      : aomoriRival(game) === 'iwate-kodamaru'
        ? '火の 国語'
        : '木の 生活科';
  field.setGame(won ? setAomoriRikuResult(game, true) : prepareAomoriRikuRetry(game));
  field.refresh();
  await field.talk(
    won
      ? [
          { speaker: 'リク', text: 'やるな！ その 相棒と、いい 勝負だった。次に 会ったら また やろう。' },
          {
            speaker: 'シオリ',
            text: '相棒の いいところ、見えたね。弘前の 方も、いっしょに 見に 行けると いいな。',
          },
          { speaker: 'カナエ', text: '弘前の りんご園へ 行ってみて。岩木山が 見える 方だよ。' },
        ]
      : [
          { speaker: 'リク', text: '何度でも 勝負しよう。草むらで 相性の いい 仲間を さがすのも ありだぞ。' },
          ...(firstLoss
            ? [
                {
                  speaker: 'カナエ',
                  text: 'むすび玉を 一つ 渡すね。野生の マナビモノと 会ったら、どうぐから 使ってみて。',
                },
              ]
            : []),
        ],
  );
}

export async function applyAomoriMusubiResult(
  field: PlazaField,
  area: string,
  context: EncounterContext,
  outcome: BattleEndPayload['outcome'],
): Promise<void> {
  const game = field.gs();
  if (
    outcome !== 'recruited' ||
    context.source.type !== 'random' ||
    area !== 'aomori' ||
    !game ||
    !aomoriMusubiPending(game)
  )
    return;
  const recruit = game.party.owned.at(-1);
  field.setGame(
    markDone(game, {
      eventId: AOMORI_MUSUBI_LESSON,
      ...(recruit ? { flag: 'story.aomori.musubi.' + recruit.uid.replace('#', '.') } : {}),
    }),
  );
  if (recruit) {
    const name = await field.nickname(recruit.uid, recruit.monsterId);
    const current = field.gs();
    if (name && current)
      field.setGame({
        ...current,
        updatedAt: Date.now(),
        party: {
          ...current.party,
          owned: current.party.owned.map((monster) =>
            monster.uid === recruit.uid ? { ...monster, nickname: name } : monster,
          ),
        },
      });
  }
  await field.talk([
    { speaker: 'カナエ', text: '新しい 仲間が 来たね。相棒と いっしょに、リクの ところへ もどろう。' },
  ]);
}

export function aomoriNickname(root: HTMLElement, name: string): Promise<string> {
  return new Promise((resolve) =>
    render(
      h(StoryNamePrompt, {
        companion: name,
        onDecide: (nickname) => {
          render(null, root);
          resolve(nickname);
        },
      }),
      root,
    ),
  );
}

export async function applyAomoriEncounter(
  field: PlazaField,
  area: string,
  context: EncounterContext,
  outcome: BattleEndPayload['outcome'],
): Promise<boolean> {
  switch (context.source.type) {
    case 'aomori-first-wild':
      await finishAomoriFirstWild(outcome, field);
      field.refresh();
      return true;
    case 'aomori-rival':
      await finishAomoriRival(field, outcome === 'victory');
      return true;
    case 'aomori-festival':
      await aomoriFestivalResult(field, outcome);
      field.refresh();
      return true;
    default:
      await applyAomoriMusubiResult(field, area, context, outcome);
      return false;
  }
}
