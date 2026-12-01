import { aomoriKagurabiPhase } from '../../core/progression/aomoriKagurabi';
import type { ContentIndex } from '../../core/content/loader';
import type { Area } from '../../core/content/schemas';
import { canChallengeIslandBoss } from '../../core/progression/island';
import type { GameState } from '../../core/state/schema';
import { t } from '../../ui/i18n';
import type { MapKind } from './geography';
import type { InterPrefectureLink } from './interPrefectureLink';
import { guidanceNextLink } from './michiruGuide';
import { directionToTile, guidanceMarker, nextRegionGate, type QuestDirection } from './questDirection';

interface GuidanceInput {
  game: GameState | undefined;
  content: ContentIndex | undefined;
  area: Area | undefined;
  active: boolean | undefined;
  kind: MapKind;
  region: string | null;
  bosses: ReadonlyMap<number, { regionId: string; boss: { tile: number } }>;
  gates: ReadonlyMap<number, { tile: number; between: [string, string] }>;
  blocked: ReadonlySet<number>;
  transitions: ReadonlyMap<number, { map: string }>;
  locked(tile: number): boolean;
  areaBoss: { tile: number } | null;
  links: Iterable<[number, InterPrefectureLink]>;
  player: [number, number];
  width: number;
}

/** 実在する入口と進行状態だけを使い、HUD向けの目的と方向を選ぶ。 */
export function resolveQuestGuidance(input: GuidanceInput): {
  direction: QuestDirection | 'map' | 'none';
  label: string;
  marker?: { x: number; y: number; angle: number };
  target?: [number, number];
} | null {
  const { game, content, area, kind } = input;
  if (!game || !content || !area || !input.active || !(game.progress.counters['story.prologue'] ?? 0))
    return null;
  if (content.world.islands.some((island) => canChallengeIslandBoss(content.world, island.id, game.progress)))
    return { direction: 'map', label: t('field.questDirection.islandBoss') };

  let tile: number | undefined;
  let label = '';
  if (kind === 'field' && !game.progress.areaSigns.includes(area.id)) {
    const boss = [...input.bosses.values()].find((candidate) => candidate.regionId === input.region);
    if (boss) {
      tile = boss.boss.tile;
      label =
        area.id === 'aomori' && boss.regionId === 'nebuta' && aomoriKagurabiPhase(game) === 'rescue'
          ? t('field.aomoriOpening.rescueGoal')
          : t('field.questDirection.regionBoss');
    } else if (input.bosses.size > 0 && input.region) {
      tile =
        nextRegionGate(
          input.region,
          [...input.bosses.values()].map((candidate) => candidate.regionId),
          [...input.gates.values()].map((gate) => ({ ...gate, open: !input.blocked.has(gate.tile) })),
        ) ?? undefined;
      label =
        area.id === 'aomori' && input.region === 'nebuta' && aomoriKagurabiPhase(game) === 'following'
          ? t('field.aomoriOpening.followGoal')
          : t('field.questDirection.regionBoss');
    } else if (input.bosses.size === 0) {
      tile = [...input.transitions].find(
        ([index, transition]) => transition.map === area.mapKeys?.dungeon && !input.locked(index),
      )?.[0];
      label = t('field.questDirection.dungeon');
    }
  } else if (kind === 'dungeon' && input.areaBoss) {
    tile = input.areaBoss.tile;
    label = t('field.questDirection.dungeon');
  }
  if (tile === undefined && kind === 'field') {
    const links = [...input.links];
    const next = guidanceNextLink(
      game,
      area.id,
      content.world,
      links.map(([, link]) => link),
    );
    if (next) {
      tile = links.find(([, link]) => link === next)?.[0];
      label = t('field.questDirection.nextArea');
    }
  }
  if (tile === undefined && kind !== 'field') {
    tile = [...input.transitions].find(
      ([index, transition]) => transition.map === area.mapKeys?.field && !input.locked(index),
    )?.[0];
    label = t('field.questDirection.outside');
  }
  if (tile === undefined) return null;
  const target: [number, number] = [tile % input.width, Math.floor(tile / input.width)];
  const direction = directionToTile(input.player, target);
  const marker = guidanceMarker(input.player, target);
  return direction && marker ? { direction, label, marker, target } : { direction: 'none', label, target };
}
