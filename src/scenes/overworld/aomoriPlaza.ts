import { equippedAppearance } from '../../core/progression/bag';
import type { GameState } from '../../core/state/schema';
import { aomoriBranchShot, stagedAomoriLines, hasSeenAomoriTownPaper } from './aomoriPaper';
import { t } from '../../ui/i18n';
import { finishAomoriFirstWild } from './aomoriOpeningBattle';
import { aomoriFestivalResult, aomoriRegionalDefeat } from './aomoriChapter';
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
import { STORY_COMPANION_IDS, storyCompanionId } from '../../core/progression/storyCompanion';
import type { BattleSceneData } from '../battle/contracts';
import type { AomoriStoryField } from './aomoriChapter';
import { aomoriPlazaChallengeArt, aomoriPlazaPartnerArt, aomoriPlazaReunionArt } from './aomoriPlazaArt';

interface PlazaField extends AomoriStoryField {
  chooseCompanion(): Promise<void>;
  startRival(data: BattleSceneData): void;
  refresh(): void;
  companionName(id: string): string;
  nickname(id: string, shot: string): Promise<string>;
}

export async function aomoriPlaza(field: PlazaField): Promise<void> {
  const game = field.gs();
  if (!game || !aomoriPlazaPending(game)) return;
  if (!storyCompanionId(game)) {
    await field.talk(
      [
        { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.meetAtPlaza') },
        {
          speaker: t('field.aomoriRoute.shiori'),
          text: t(
            hasSeenAomoriTownPaper(game)
              ? 'field.aomoriRoute.plazaNotebook'
              : 'field.aomoriRoute.plazaLandmarks',
          ),
        },
        { speaker: t('field.aomoriRoute.shiori'), text: t('field.aomoriRoute.shioriPurpose') },
        { speaker: t('field.aomoriRoute.riku'), text: t('field.aomoriRoute.rikuPurpose') },
        { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.pickPartner') },
      ].map((line) => ({ ...line, shot: aomoriPlazaReunionArt })),
    );
    await field.chooseCompanion();
  }
  const chosen = field.gs() ?? game;
  if (!chosen.progress.counters['story.aomori.riku']) {
    const heroPartner = storyCompanionId(chosen);
    const rikuPartner = aomoriRival(chosen);
    const shioriPartner = STORY_COMPANION_IDS.find((id) => id !== heroPartner && id !== rikuPartner);
    if (!heroPartner || !rikuPartner || !shioriPartner) return;
    await field.talk([
      {
        text: t('field.aomoriRoute.joined', { name: field.companionName(heroPartner) }),
        shot: aomoriPlazaPartnerArt(heroPartner),
      },
      {
        text: t('field.aomoriRoute.otherChoices', {
          shiori: field.companionName(shioriPartner),
          riku: field.companionName(rikuPartner),
        }),
        shot: aomoriPlazaPartnerArt(heroPartner),
      },
      {
        speaker: t('field.aomoriRoute.riku'),
        text: t('field.aomoriRoute.rikuChallenge'),
        shot: aomoriPlazaChallengeArt(heroPartner),
      },
    ]);
  } else {
    const recruited = game.progress.eventsDone.includes(AOMORI_MUSUBI_LESSON);
    const recruit = game.party.owned.find(({ uid }) =>
      game.progress.eventsDone.includes('story.aomori.musubi.' + uid.replace('#', '.')),
    );
    const shot = aomoriBranchShot(8, game, recruit?.monsterId);
    const choice = await field.choose(
      stagedAomoriLines(shot, [
        {
          speaker: t('field.aomoriRoute.riku'),
          text: t(recruited ? 'field.aomoriRoute.rikuRematchWithRecruit' : 'field.aomoriRoute.rikuRematch'),
        },
      ]),
      [t('field.aomoriRoute.rematch'), t('field.aomoriRoute.prepare')],
    );
    if (choice !== 0) return;
  }

  const enemyId = aomoriRival(field.gs() ?? game);
  if (enemyId) field.startRival({ enemyId, level: 4, zone: 'field', isBoss: true });
}

export async function finishAomoriRival(field: PlazaField, won: boolean): Promise<void> {
  const game = field.gs();
  if (!game || !aomoriPlazaPending(game)) return;
  if (won) {
    await field.talk(
      stagedAomoriLines(aomoriBranchShot(26, game), [
        { speaker: t('field.aomoriRoute.riku'), text: t('field.aomoriRoute.rikuVictory') },
        { speaker: t('field.aomoriRoute.shiori'), text: t('field.aomoriRoute.shioriAfterRiku') },
        { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.kanaeAfterRiku') },
      ]),
    );
    const current = field.gs();
    if (current && aomoriPlazaPending(current)) {
      field.setGame(setAomoriRikuResult(current, true));
      field.refresh();
    }
    return;
  }
  const firstLoss = !game.progress.counters['story.aomori.riku'];
  const recommendation =
    aomoriRival(game) === 'iwate-kagurabi'
      ? t('field.aomoriRoute.waterMath')
      : aomoriRival(game) === 'iwate-kodamaru'
        ? t('field.aomoriRoute.fireJapanese')
        : t('field.aomoriRoute.woodLife');
  field.setGame(prepareAomoriRikuRetry(game));
  field.refresh();
  const partner = storyCompanionId(game);
  const praise =
    partner &&
    {
      'iwate-kagurabi': 'rikuPraiseKagurabi',
      'iwate-kodamaru': 'rikuPraiseKodamaru',
      'iwate-izumiko': 'rikuPraiseIzumiko',
    }[partner];
  await field.talk([
    ...stagedAomoriLines(aomoriBranchShot(24, game), [
      ...(praise ? [{ speaker: t('field.aomoriRoute.riku'), text: t(`field.aomoriRoute.${praise}`) }] : []),
      {
        speaker: t('field.aomoriRoute.riku'),
        text: t('field.aomoriRoute.rikuAdvice', { element: recommendation }),
      },
    ]),
    ...(firstLoss
      ? stagedAomoriLines(aomoriBranchShot(7, game), [
          {
            speaker: t('field.aomoriRoute.kanae'),
            text: t('field.aomoriRoute.giveOrb'),
          },
        ])
      : []),
  ]);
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
  const recruit = game.party.owned.filter(({ monsterId }) => monsterId === context.battle.enemyId).at(-1);
  if (!recruit) return;
  const shot = aomoriBranchShot(25, game, recruit.monsterId);
  await field.talk(
    stagedAomoriLines(shot, [
      { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.meetNewAlly') },
      {
        speaker: t('field.aomoriRoute.kanae'),
        text: t('field.aomoriRoute.chooseRecruitName'),
      },
    ]),
  );
  const name = await field.nickname(recruit.monsterId, shot);
  const current = field.gs();
  if (!current || !aomoriMusubiPending(current)) return;
  const named = name
    ? {
        ...current,
        party: {
          ...current.party,
          owned: current.party.owned.map((monster) =>
            monster.uid === recruit.uid ? { ...monster, nickname: name } : monster,
          ),
        },
      }
    : current;
  field.setGame(
    markDone(named, {
      eventId: AOMORI_MUSUBI_LESSON,
      flag: 'story.aomori.musubi.' + recruit.uid.replace('#', '.'),
    }),
  );
  field.refresh();
  await field.talk(
    stagedAomoriLines(shot, [
      {
        speaker: t('field.aomoriRoute.kanae'),
        text: t('field.aomoriRoute.afterNickname', { name: name || field.companionName(recruit.monsterId) }),
      },
    ]),
  );
}

export function aomoriNickname(
  root: HTMLElement,
  name: string | undefined,
  shot: string,
  refreshHud: () => void,
  game?: GameState,
): Promise<string> {
  name ??= t('field.aomoriRoute.newAlly');
  return new Promise((resolve) => {
    render(
      h(StoryNamePrompt, {
        companion: name,
        appearance: game && equippedAppearance(game),
        shot,
        onDecide: (nickname) => {
          render(null, root);
          refreshHud();
          resolve(nickname);
        },
      }),
      root,
    );
    refreshHud();
  });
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
    case 'region-boss':
      if (area === 'aomori' && outcome === 'defeat')
        await aomoriRegionalDefeat(field, context.source.regionId);
      return false;
    default:
      await applyAomoriMusubiResult(field, area, context, outcome);
      return false;
  }
}
