import { t } from '../../ui/i18n';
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
import {
  hasStoryCompanion,
  STORY_COMPANION_IDS,
  storyCompanionId,
} from '../../core/progression/storyCompanion';
import type { BattleSceneData } from '../battle/contracts';
import type { AomoriStoryField } from './aomoriChapter';
import { aomoriPlazaChallengeArt, aomoriPlazaPartnerArt, aomoriPlazaReunionArt } from './aomoriPlazaArt';

interface PlazaField extends AomoriStoryField {
  chooseCompanion(): Promise<void>;
  startRival(data: BattleSceneData): void;
  refresh(): void;
  companionName(id: string): string;
  nickname(uid: string, def: string): Promise<string>;
}

export async function aomoriPlaza(field: PlazaField): Promise<void> {
  const game = field.gs();
  if (!game || !aomoriPlazaPending(game)) return;
  if (!hasStoryCompanion(game)) {
    await field.talk(
      [
        { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.meetAtPlaza') },
        { speaker: t('field.aomoriRoute.shiori'), text: t('field.aomoriRoute.shioriPurpose') },
        { speaker: t('field.aomoriRoute.riku'), text: t('field.aomoriRoute.rikuPurpose') },
        { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.pickPartner') },
      ].map((line) => ({ ...line, illustration: aomoriPlazaReunionArt })),
    );
    await field.chooseCompanion();
    const chosen = field.gs() ?? game;
    const heroPartner = storyCompanionId(chosen);
    const rikuPartner = aomoriRival(chosen);
    const shioriPartner = STORY_COMPANION_IDS.find((id) => id !== heroPartner && id !== rikuPartner);
    if (!heroPartner || !rikuPartner || !shioriPartner) return;
    await field.talk([
      {
        text: t('field.aomoriRoute.otherChoices', {
          shiori: field.companionName(shioriPartner),
          riku: field.companionName(rikuPartner),
        }),
        illustration: aomoriPlazaPartnerArt(heroPartner),
      },
      {
        speaker: t('field.aomoriRoute.riku'),
        text: t('field.aomoriRoute.rikuChallenge'),
        illustration: aomoriPlazaChallengeArt(heroPartner),
      },
    ]);
  } else if (
    (await field.choose(
      [{ speaker: t('field.aomoriRoute.riku'), text: t('field.aomoriRoute.rikuRematch') }],
      [t('field.aomoriRoute.rematch'), t('field.aomoriRoute.prepare')],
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
      ? t('field.aomoriRoute.waterMath')
      : aomoriRival(game) === 'iwate-kodamaru'
        ? t('field.aomoriRoute.fireJapanese')
        : t('field.aomoriRoute.woodLife');
  field.setGame(won ? setAomoriRikuResult(game, true) : prepareAomoriRikuRetry(game));
  field.refresh();
  await field.talk(
    won
      ? [
          { speaker: t('field.aomoriRoute.riku'), text: t('field.aomoriRoute.rikuVictory') },
          {
            speaker: t('field.aomoriRoute.shiori'),
            text: t('field.aomoriRoute.shioriAfterRiku'),
          },
          { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.kanaeAfterRiku') },
        ]
      : [
          {
            speaker: t('field.aomoriRoute.riku'),
            text: t('field.aomoriRoute.rikuAdvice', { element: recommendation }),
          },
          ...(firstLoss
            ? [
                {
                  speaker: t('field.aomoriRoute.kanae'),
                  text: t('field.aomoriRoute.giveOrb'),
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
  await field.talk([{ speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.afterNickname') }]);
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
