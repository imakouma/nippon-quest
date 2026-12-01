import script from '../../../content/story/aomori-field-story.json';
import { rewardAreaBoss, markDone } from '../../core/progression/eventReward';
import { areaBossFlag, regionBossDefeated } from '../../core/progression/route';
import { aomoriPlazaPending } from '../../core/progression/aomoriKodamaru';
import type { GameState } from '../../core/state/schema';
import type { BattleSceneData } from '../battle/contracts';
import type { DialogueLine } from '../../ui/dialogue';

type Beat = { id: number; place: string; summary: string; dialogue: DialogueLine[] };
type Activity = { id: number; place: string; scenes: Beat[]; prompt: string; answer: string; other: string };
type Chapter = { arrival: Beat[]; activities: Activity[]; before: Beat[]; after: Beat[] };
const chapters: Readonly<Record<string, Chapter>> = script;
const prefix = 'story.aomori.';
const done = (game: GameState, id: number) => game.progress.eventsDone.includes(prefix + id);
const beats = (pages: Beat[]): DialogueLine[] =>
  pages.flatMap(({ place, summary, dialogue }) => [{ speaker: place, text: summary }, ...dialogue]);

export interface AomoriStoryField {
  gs(): GameState | undefined;
  setGame(game: GameState): void;
  talk(lines: DialogueLine[]): Promise<void>;
  choose(lines: DialogueLine[], choices: string[]): Promise<number>;
}

export function aomoriStoryActive(game: GameState | undefined): game is GameState {
  return game?.progress.counters['story.aomori.izumiko'] === 1;
}

export function aomoriGateOverride(
  game: GameState | undefined,
  between: readonly string[],
): boolean | undefined {
  if (!aomoriStoryActive(game)) return;
  if (between.includes('towada') && between.includes('hirosaki'))
    return ['hirosaki', 'shirakami'].every((id) => regionBossDefeated(game.progress, 'aomori', id));
  if (between.includes('shirakami') && between.includes('hirosaki')) return !aomoriPlazaPending(game);
  if (between.includes('hirosaki') && between.includes('sannai')) return !aomoriPlazaPending(game);
}

function record(field: AomoriStoryField, id: number): void {
  const game = field.gs();
  if (game) field.setGame(markDone(game, { eventId: prefix + id }));
}

/** Opens the places around the landmark in any order. The boss unlocks after the local tasks. */
export async function aomoriChapterBefore(field: AomoriStoryField, id: string): Promise<boolean> {
  const chapter = chapters[id];
  const game = field.gs();
  if (!chapter || !aomoriStoryActive(game)) return true;
  if (id === 'final' && chapter.activities.some((activity) => !done(game, activity.id))) {
    await field.talk([
      { speaker: 'カナエ', text: '青森の 町の ねぶた広場へ もどろう。そこで 合図を 三つ、練習して こよう。' },
    ]);
    return false;
  }
  await chapterArrival(field, chapter, game);
  while (true) {
    const state = field.gs();
    if (!state) return false;
    const pending = chapter.activities.filter((activity) => !done(state, activity.id));
    if (!pending.length) break;
    const choice = await field.choose(
      [{ text: '相棒と どこを 見に行く？' }],
      [...pending.map(({ place }) => place), 'いまは もどる'],
    );
    const next = pending[choice];
    if (!next) return false;
    await runActivity(field, next);
  }
  if (id === 'final') {
    return (
      (await field.choose(
        [{ speaker: 'ツガルのぬし', text: '海峡の 岸へ、どう 合図を 返すか。相棒と 見せてくれるか？' }],
        ['相棒と 挑む', 'あとで 来る'],
      )) === 0
    );
  }

  return (await field.choose(beats(chapter.before), ['相棒と 挑む', 'あとで 来る'])) === 0;
}

export function aomoriChapterAfter(game: GameState, id: string): DialogueLine[] | undefined {
  if (!aomoriStoryActive(game) || !chapters[id]) return undefined;
  return beats(chapters[id].after);
}

async function chapterArrival(field: AomoriStoryField, chapter: Chapter, game: GameState): Promise<void> {
  const first = chapter.arrival[0]!;
  if (done(game, first.id) || chapter.activities.some((activity) => activity.id === first.id)) return;
  await field.talk(beats(chapter.arrival));
  record(field, first.id);
}

async function runActivity(field: AomoriStoryField, next: Activity): Promise<void> {
  const reading = beats(next.scenes);
  const answerFirst = next.id % 2 === 0;
  const picked = await field.choose(
    [{ speaker: next.place, text: next.prompt }],
    answerFirst ? [next.answer, next.other, 'あとで 考える'] : [next.other, next.answer, 'あとで 考える'],
  );
  if (picked < 0 || picked > 1) return;
  if (picked !== (answerFirst ? 0 : 1)) {
    await field.talk([{ text: '相棒が 目印の そばに もどった。いっしょに もう一度 見てみよう。' }]);
    return;
  }
  await field.talk(reading);
  record(field, next.id);
}

export const AOMORI_FINAL_BATTLE = prefix + 'final-battle';
export const AOMORI_FESTIVAL_BATTLE = prefix + '87';

export function aomoriFestivalResult(field: AomoriStoryField, outcome: string): Promise<void> {
  if (outcome === 'victory') {
    record(field, 87);
    return field.talk([
      { speaker: 'ネブタイショウ', text: '一拍 たたいたら、返事を 待つ。それから 山車を 動かすんだった！' },
      {
        speaker: 'カナエ',
        text: 'まつりの 準備は 町の 人に まかせよう。つぎは ツガルのぬしに、海の 合図を 見せに 行こう。',
      },
    ]);
  }
  return field.talk([
    { speaker: 'ネブタイショウ', text: '灯りは このまま。休んだら、もう一度 息を 合わせような。' },
  ]);
}

export function aomoriFinalBattleLines(): DialogueLine[] {
  return beats(chapters.final!.before);
}

export async function visitAomoriStoryPlace(
  field: AomoriStoryField,
  name: string,
): Promise<'festival' | undefined> {
  const game = field.gs();
  if (!aomoriStoryActive(game)) return;
  const [, region, page] = name.split('.');
  const chapter = chapters[region ?? ''];
  if (!chapter) return;
  if (region === 'final') {
    if (!regionBossDefeated(game.progress, 'aomori', 'oma')) return;
    if (page === 'ending') {
      if (
        !game.progress.eventsDone.includes(AOMORI_FINAL_BATTLE) ||
        game.progress.areaSigns.includes('aomori')
      )
        return;
      await field.talk(beats(chapter.after));
      const current = field.gs();
      if (current) field.setGame(rewardAreaBoss(current, 'aomori').state);
      return;
    }
  }
  const activity = chapter.activities.find(({ id }) => String(id) === page);
  if (!activity || done(game, activity.id) || game.progress.eventsDone.includes(areaBossFlag('aomori')))
    return;
  await chapterArrival(field, chapter, game);
  if (region === 'final' && activity.id === 87) {
    if (![85, 86].every((id) => done(game, id))) {
      await field.talk([
        { speaker: 'ネブタイショウ', text: '作業小屋で 札を 並べて、通りの 角から 返事を しておくれ。' },
      ]);
      return;
    }
    const practice = await field.choose(
      [{ speaker: 'ネブタイショウ', text: 'トン。今の 一拍、どう 返す？' }],
      ['一拍 返す', 'ずっと たたきつづける', 'あとで 来る'],
    );
    if (practice !== 0) return;
    const challenge = await field.choose(
      [{ speaker: 'ネブタイショウ', text: 'いい 返事だ。相棒と 息を 合わせる ところも、見せて くれるか？' }],
      ['相棒と 挑む', 'あとで 来る'],
    );
    return challenge === 0 ? 'festival' : undefined;
  }
  await runActivity(field, activity);
}

export function aomoriFestivalBattle(level: number): BattleSceneData {
  return { enemyId: 'aomori-midboss-nebuta-taisho', level, zone: 'field', isBoss: true };
}
