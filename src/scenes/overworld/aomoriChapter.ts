import type Phaser from 'phaser';
import {
  aomoriBranchIllustration,
  aomoriPaperAddition,
  illustratedAomoriLines,
  aomoriRegionalPaper,
} from './aomoriPaper';
import { t } from '../../ui/i18n';
import script from '../../../content/story/aomori-field-story.json';
import { rewardAreaBoss, markDone } from '../../core/progression/eventReward';
import { areaBossFlag, regionBossDefeated } from '../../core/progression/route';
import { aomoriPlazaPending } from '../../core/progression/aomoriKodamaru';
import type { GameState } from '../../core/state/schema';
import type { BattleSceneData } from '../battle/contracts';
import type { DialogueLine } from '../../ui/dialogue';

type StoryLine = DialogueLine & { when?: string };
type Beat = { id: number; place: string; summary: string; dialogue: StoryLine[] };
type Activity = { id: number; place: string; scenes: Beat[]; prompt: string; answer: string; other: string };
type Chapter = { arrival: Beat[]; activities: Activity[]; before: Beat[]; after: Beat[] };
const chapters: Readonly<Record<string, Chapter>> = script;
const towadaDeparture = script.shirakami.after.find(({ id }) => id === 38)!;
const festivalBeat = script.final.activities.find(({ id }) => id === 87)!.scenes[0]!;
const tsugaruBeat = script.final.before[0]!;
const prefix = 'story.aomori.';
const done = (game: GameState, id: number) => game.progress.eventsDone.includes(prefix + id);
const beats = (pages: Beat[], game?: GameState): DialogueLine[] =>
  pages.flatMap(({ id, place, summary, dialogue }) => {
    const orchardDone = Boolean(game && done(game, 9));
    const lines = [
      { speaker: place, text: summary },
      ...dialogue.filter(({ when }) => {
        if (when === 'forestDone' || when === 'forestPending')
          return Boolean(game && done(game, 30)) === (when === 'forestDone');
        if (when === 'lanternDone') return Boolean(game && done(game, 13));
        if (when === 'hasHirosakiApple') return (game?.inventory['aomori-ringo'] ?? 0) > 0;
        return !when || (when === 'orchardDone') === orchardDone;
      }),
    ];
    return aomoriRegionalPaper(id, lines, game);
  });

export interface AomoriStoryField {
  gs(): GameState | undefined;
  setGame(game: GameState): void;
  talk(lines: DialogueLine[]): Promise<void>;
  choose(lines: DialogueLine[], choices: string[]): Promise<number>;
  repairHirosakiBridge?(): Promise<boolean>;
  night?(lines: DialogueLine[]): Promise<void>;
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
      { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.practiceInTown') },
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
      [{ text: t('field.aomoriRoute.choosePlace') }],
      [...pending.map(({ place }) => place), t('field.aomoriRoute.returnNow')],
    );
    const next = pending[choice];
    if (!next) return false;
    await runActivity(field, next);
  }
  if (id === 'towada') {
    const [appearance, invitation, signal] = script.towada.before;
    await field.talk(appearance!.dialogue.slice(0, 2));
    await field.talk(aomoriRegionalPaper(appearance!.id, appearance!.dialogue.slice(2), game));
    const choice = await field.choose(beats([invitation!], game), [
      t('field.aomoriRoute.challenge'),
      t('field.aomoriRoute.retryLater'),
    ]);
    if (choice !== 0) return false;
    await field.talk(beats([signal!], game));
    return true;
  }
  if (id === 'final') {
    return (
      (await field.choose(
        aomoriRegionalPaper(
          tsugaruBeat.id,
          [
            ...tsugaruBeat.dialogue.slice(0, 2),
            { speaker: t('field.aomoriRoute.tsugaruBoss'), text: t('field.aomoriRoute.shoreChallenge') },
          ],
          game,
        ),
        [t('field.aomoriRoute.challenge'), t('field.aomoriRoute.retryLater')],
      )) === 0
    );
  }

  return (
    (await field.choose(beats(chapter.before, game), [
      t('field.aomoriRoute.challenge'),
      t('field.aomoriRoute.retryLater'),
    ])) === 0
  );
}

export async function aomoriRegionalDefeat(field: AomoriStoryField, region: string): Promise<void> {
  const game = field.gs();
  if (!aomoriStoryActive(game)) return;
  if (region !== 'hirosaki' && region !== 'shirakami') return;
  const hirosaki = region === 'hirosaki';
  const line = hirosaki
    ? { speaker: t('field.hirosakiSakura.boss'), text: t('field.hirosakiSakura.defeat') }
    : { speaker: t('field.shirakamiForest.boss'), text: t('field.shirakamiForest.defeat') };
  await field.talk(aomoriRegionalPaper(hirosaki ? 33 : 36, [line], game));
}

export function aomoriChapterAfter(game: GameState, id: string): DialogueLine[] | undefined {
  if (!aomoriStoryActive(game) || !chapters[id]) return undefined;
  if (id === 'towada')
    return beats(
      chapters.towada!.after.filter(({ id: page }) => page !== 47),
      game,
    );
  if (id !== 'hirosaki' && id !== 'shirakami') return beats(chapters[id].after, game);
  const other = id === 'hirosaki' ? 'shirakami' : 'hirosaki';
  const ending = chapters[id].after.filter(({ id: page }) => page !== towadaDeparture.id);
  if (regionBossDefeated(game.progress, 'aomori', other)) return beats([...ending, towadaDeparture], game);
  const last = ending.at(-1)!;
  ending[ending.length - 1] = {
    ...last,
    dialogue: [
      ...last.dialogue,
      { speaker: t('field.prologueFairy'), text: t(`field.aomoriTowada.next.${other}`) },
    ],
  };
  return beats(ending, game);
}

async function chapterArrival(field: AomoriStoryField, chapter: Chapter, game: GameState): Promise<void> {
  const first = chapter.arrival[0]!;
  if (done(game, first.id) || chapter.activities.some((activity) => activity.id === first.id)) return;
  await field.talk([
    ...beats(chapter.arrival, game),
    ...(chapter === chapters.final ? aomoriPaperAddition(183, game) : []),
  ]);
  record(field, first.id);
}

async function runActivity(field: AomoriStoryField, next: Activity): Promise<void> {
  if (next === script.hirosaki.activities.find(({ id }) => id === 11) && field.repairHirosakiBridge) {
    const game = field.gs();
    await field.talk(aomoriRegionalPaper(27, [next.scenes[0]!.dialogue[0]!], game));
    if (!(await field.repairHirosakiBridge())) return;
    await field.talk(
      aomoriRegionalPaper(
        11,
        [{ speaker: t('field.hirosakiBridge.keeper'), text: t('field.hirosakiBridge.bridgeAfter') }],
        game,
      ),
    );
    record(field, next.id);
    return;
  }
  const { scenes } = next;
  const game = field.gs();
  const sakura = next.id === 32 && next === chapters.hirosaki?.activities.find(({ id }) => id === 32);
  const lantern = next.id === 13 && scenes[0]?.id === 13;
  if (lantern && game && !done(game, 28)) {
    await field.talk([{ text: t('field.nishimeya.woodFirst') }]);
    return;
  }
  const forest = next.id === 30 && scenes[0]?.id === 29;
  const staged = sakura || lantern || forest;
  if (staged) await field.talk(beats(scenes.slice(0, 1), game));
  const illustratedQuiz =
    chapters.towada?.activities.includes(next) || chapters.oirase?.activities.slice(0, 2).includes(next)
      ? scenes[0]
      : undefined;
  const reading = illustratedQuiz
    ? beats([{ ...illustratedQuiz, dialogue: illustratedQuiz.dialogue.slice(1) }], game)
    : beats(staged ? scenes.slice(1) : scenes, game);
  const answerFirst = next.id % 2 === 0;
  const prompt = {
    speaker: next.place,
    text: next === script.hirosaki.activities[0] ? t('field.hirosakiBridge.waterPrompt') : next.prompt,
  };
  const picked = await field.choose(
    illustratedQuiz
      ? aomoriRegionalPaper(illustratedQuiz.id, [...illustratedQuiz.dialogue.slice(0, 1), prompt], game)
      : [prompt],
    answerFirst
      ? [next.answer, next.other, t('field.aomoriRoute.thinkLater')]
      : [next.other, next.answer, t('field.aomoriRoute.thinkLater')],
  );
  if (picked < 0 || picked > 1) return;
  if (picked !== (answerFirst ? 0 : 1)) {
    await field.talk([{ text: t('field.aomoriRoute.activityHint') }]);
    return;
  }
  if (next === script.hirosaki.activities[0]) {
    const game = field.gs();
    const repaired = game && done(game, 11);
    await field.talk([
      ...aomoriRegionalPaper(
        9,
        [{ speaker: t('field.hirosakiBridge.grower'), text: t('field.hirosakiBridge.orchardSuccess') }],
        game,
      ),
      ...aomoriRegionalPaper(
        10,
        [
          {
            speaker: t('field.hirosakiBridge.grower'),
            text: t(repaired ? 'field.hirosakiBridge.alreadyRepaired' : 'field.hirosakiBridge.bridgeNext'),
          },
        ],
        game,
      ),
    ]);
  } else {
    await field.talk(reading);
  }
  record(field, next.id);
}

export const AOMORI_FINAL_BATTLE = prefix + 'final-battle';
export const AOMORI_FESTIVAL_BATTLE = prefix + '87';

export function isAomoriFinalSignAvailable(game: GameState | undefined, name: string): boolean {
  if (!aomoriStoryActive(game) || !regionBossDefeated(game.progress, 'aomori', 'oma')) return false;
  if (name === 'story.final.ending') {
    return (
      game.progress.eventsDone.includes(AOMORI_FINAL_BATTLE) && !game.progress.areaSigns.includes('aomori')
    );
  }
  const activity = chapters.final!.activities.find(({ id }) => name === `story.final.${id}`);
  return Boolean(
    activity &&
    !done(game, activity.id) &&
    !game.progress.eventsDone.includes(areaBossFlag('aomori')) &&
    (activity.id !== 87 || [85, 86].every((id) => done(game, id))),
  );
}

export function registerAomoriStorySign(
  scene: Phaser.Scene,
  name: string,
  x: number,
  y: number,
  tile: number,
  signs: Map<number, () => Promise<void>>,
  run: () => Promise<void>,
): void {
  const sign = scene.add.image(x, y, 'fld.sign').setDepth(y);
  if (!name.startsWith('story.final.')) {
    signs.set(tile, run);
    return;
  }
  const sync = () => {
    const available = isAomoriFinalSignAvailable(scene.registry.get('game') as GameState | undefined, name);
    sign.setVisible(available);
    if (available) signs.set(tile, run);
    else if (signs.get(tile) === run) signs.delete(tile);
  };
  sync();
  scene.registry.events.on('changedata-game', sync);
  scene.events.once('shutdown', () => scene.registry.events.off('changedata-game', sync));
}

export function aomoriFestivalResult(field: AomoriStoryField, outcome: string): Promise<void> {
  if (outcome === 'victory') {
    record(field, 87);
    return field.talk(aomoriRegionalPaper(festivalBeat.id, festivalBeat.dialogue.slice(3), field.gs()));
  }
  return field.talk([
    { speaker: t('field.aomoriRoute.nebutaTaisho'), text: t('field.aomoriRoute.festivalRetry') },
  ]);
}

export function aomoriFinalBattleLines(game: GameState): DialogueLine[] {
  return aomoriRegionalPaper(tsugaruBeat.id, tsugaruBeat.dialogue.slice(2), game);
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
  if (name === 'story.towada.47') {
    const arrival = chapter.after.find(({ id }) => id === 47);
    if (arrival && regionBossDefeated(game.progress, 'aomori', 'towada') && !done(game, 47)) {
      await field.talk(beats([arrival], game));
      record(field, 47);
    }
    return;
  }
  if (region === 'final') {
    if (!regionBossDefeated(game.progress, 'aomori', 'oma')) return;
    if (page === 'ending') {
      if (
        !game.progress.eventsDone.includes(AOMORI_FINAL_BATTLE) ||
        game.progress.areaSigns.includes('aomori')
      )
        return;
      const [festival, morning] = chapter.after;
      const morningImage = aomoriBranchIllustration(90, game);
      if (festival)
        await (field.night ?? field.talk)([
          ...illustratedAomoriLines(aomoriBranchIllustration(184, game), aomoriPaperAddition(184)),
          ...illustratedAomoriLines(aomoriBranchIllustration(89, game), beats([festival])),
        ]);
      if (morning) await field.talk(illustratedAomoriLines(morningImage, beats([morning])));
      const current = field.gs();
      if (current) {
        const { state, awarded } = rewardAreaBoss(current, 'aomori');
        field.setGame(state);
        const lines = [{ text: t('field.aomoriRoute.borderNowOpen') }];
        if (awarded > 0) lines.push({ text: t('field.trialCoreReward', { n: awarded }) });
        await field.talk(illustratedAomoriLines(morningImage, lines));
      }
      return;
    }
  }
  const activity = chapter.activities.find(({ id }) => String(id) === page);
  if (!activity || done(game, activity.id) || game.progress.eventsDone.includes(areaBossFlag('aomori')))
    return;
  if (region !== 'shirakami' || activity.id !== 13) await chapterArrival(field, chapter, game);
  if (region === 'final' && activity.id === 86 && !done(game, 85)) {
    await field.talk([
      { speaker: t('field.aomoriRoute.nebutaTaisho'), text: t('field.aomoriRoute.festivalMakeCardsFirst') },
    ]);
    return;
  }
  if (region === 'final' && activity.id === 87) {
    if (![85, 86].every((id) => done(game, id))) {
      await field.talk([
        { speaker: t('field.aomoriRoute.nebutaTaisho'), text: t('field.aomoriRoute.festivalPrereqs') },
      ]);
      return;
    }
    const practice = await field.choose(
      aomoriRegionalPaper(
        festivalBeat.id,
        [
          ...festivalBeat.dialogue.slice(0, 3),
          { speaker: t('field.aomoriRoute.nebutaTaisho'), text: t('field.aomoriRoute.drumPractice') },
        ],
        game,
      ),
      [t('field.aomoriRoute.drumOnce'), t('field.aomoriRoute.drumRepeat'), t('field.aomoriRoute.retryLater')],
    );
    if (practice === 1) {
      await field.talk(
        aomoriRegionalPaper(
          festivalBeat.id,
          [{ speaker: t('field.aomoriRoute.nebutaTaisho'), text: t('field.aomoriRoute.drumPracticeHint') }],
          game,
        ),
      );
    }
    if (practice !== 0) return;
    const challenge = await field.choose(
      aomoriRegionalPaper(
        festivalBeat.id,
        [{ speaker: t('field.aomoriRoute.nebutaTaisho'), text: t('field.aomoriRoute.festivalChallenge') }],
        game,
      ),
      [t('field.aomoriRoute.challenge'), t('field.aomoriRoute.retryLater')],
    );
    return challenge === 0 ? 'festival' : undefined;
  }
  await runActivity(field, activity);
}

export function aomoriFestivalBattle(level: number): BattleSceneData {
  return { enemyId: 'aomori-midboss-nebuta-taisho', level, zone: 'field', isBoss: true };
}

/** The festival is at night. Tint the map during those lines and return to daylight for the farewell. */
export async function presentAomoriFestivalNight(
  scene: Phaser.Scene,
  show: () => Promise<void>,
): Promise<void> {
  const view = scene.cameras.main.worldView;
  const darkness = scene.add
    .rectangle(view.centerX, view.centerY, view.width + 32, view.height + 32, 0x151c54, 0.62)
    .setDepth(Number.MAX_SAFE_INTEGER);
  try {
    await show();
  } finally {
    darkness.destroy();
  }
}
