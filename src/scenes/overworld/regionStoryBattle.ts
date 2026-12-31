import {
  aomoriKodamaruPhase,
  completeAomoriIzumiko,
  setAomoriKodamaruPhase,
} from '../../core/progression/aomoriKodamaru';
import { setAomoriKagurabiPhase } from '../../core/progression/aomoriKagurabi';
import { rewardMarkedBoss } from '../../core/progression/eventReward';
import { regionBossDefeated, regionBossFlag } from '../../core/progression/route';
import type { GameState } from '../../core/state/schema';
import type { DialogueLine } from '../../ui/dialogue';
import { t } from '../../ui/i18n';
import type { BattleSceneData } from '../battle/contracts';
import {
  aomoriChapterAfter,
  aomoriChapterBefore,
  aomoriGateOverride,
  type AomoriStoryField,
} from './aomoriChapter';
import {
  completeKodamaruStory,
  kagurabiRescueLines,
  kagurabiVictoryLines,
  kodamaruRescueLines,
} from './aomoriOpeningBattle';
import { aomoriRescueAt, izumikoAfter, izumikoApproach } from './aomoriRescueRoute';
import { regionBossStoryLines } from './chapterMilestones';
import type { RegionBoss } from './sceneTypes';

export async function prepareRegionStoryBattle(
  field: AomoriStoryField,
  area: string,
  rb: RegionBoss,
  heroLevel: number,
): Promise<BattleSceneData | undefined> {
  const game = field.gs();
  const rescue = aomoriRescueAt(game, area, rb.regionId);
  const chapter = !rescue && area === 'aomori' && game && aomoriChapterAfter(game, rb.regionId);
  if (chapter) {
    if (!(await aomoriChapterBefore(field, rb.regionId))) return;
  } else {
    const lines =
      rescue?.id === 'nebuta'
        ? kagurabiRescueLines()
        : rescue?.id === 'sannai'
          ? kodamaruRescueLines()
          : rescue?.id === 'tsugaru'
            ? izumikoApproach()
            : [
                {
                  speaker: t('field.regionBossName', { region: rb.region.name }),
                  text: rb.region.boss?.line ?? t('field.bossBlock'),
                },
                { text: t('field.bossAsk') },
              ];
    if ((await field.choose(lines, [t('ui.yes'), t('ui.no')])) !== 0) {
      await field.talk([{ text: t('field.bossLater') }]);
      return;
    }
  }
  return {
    enemyId: rescue?.enemy ?? rb.boss.def.id,
    level: rescue?.level ?? Math.max(rb.region.boss?.level ?? 1, heroLevel),
    zone: 'field',
    isBoss: true,
  };
}

export function settleRegionStoryBattle(
  game: GameState,
  area: string,
  rb: RegionBoss,
): {
  state: GameState;
  rescue: 'nebuta' | 'sannai' | 'tsugaru' | undefined;
  lines: DialogueLine[];
} {
  const rescue = aomoriRescueAt(game, area, rb.regionId)?.id;
  const { state: reward, awarded } = rewardMarkedBoss(game, regionBossFlag(area, rb.regionId), 1);
  const state =
    rescue === 'tsugaru'
      ? completeAomoriIzumiko(reward)
      : rescue === 'sannai'
        ? setAomoriKodamaruPhase(reward, 'following')
        : rescue === 'nebuta'
          ? setAomoriKagurabiPhase(reward, 'following')
          : reward;
  const towadaGate = ['hirosaki', 'towada'] as const;
  const towadaOpened =
    area === 'aomori' &&
    aomoriGateOverride(game, towadaGate) === false &&
    aomoriGateOverride(state, towadaGate) === true;
  const lines = [
    { text: t('field.regionBossDown', { region: rb.region.name }) },
    ...(awarded > 0 ? [{ text: t('field.trialCoreReward', { n: awarded }) }] : []),
    ...(rescue === 'nebuta'
      ? kagurabiVictoryLines()
      : rescue === 'tsugaru'
        ? izumikoAfter()
        : rescue === 'sannai'
          ? []
          : ((area === 'aomori' ? aomoriChapterAfter(state, rb.regionId) : undefined) ??
            regionBossStoryLines(area, rb.regionId, rb.boss.def.name))),
  ];
  if (towadaOpened) lines.push({ text: t('field.aomoriTowada.opened') });
  return { state, rescue, lines };
}

export async function finishRegionStoryBattle(
  field: AomoriStoryField,
  rescue: ReturnType<typeof settleRegionStoryBattle>['rescue'],
  lines: DialogueLine[],
): Promise<void> {
  if (rescue === 'sannai') await completeKodamaruStory(field);
  await field.talk(lines);
}

export async function resumeRegionStoryBattle(
  field: AomoriStoryField,
  area: string,
  regionId: string,
): Promise<void> {
  if (area !== 'aomori' || regionId !== 'sannai') return;
  const game = field.gs();
  if (game && regionBossDefeated(game.progress, area, regionId) && aomoriKodamaruPhase(game) === 'following')
    await completeKodamaruStory(field);
}
