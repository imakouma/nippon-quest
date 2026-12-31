import type Phaser from 'phaser';
import {
  aomoriIzumikoPhase,
  aomoriKodamaruPhase,
  aomoriPlazaPending,
  aomoriMusubiPending,
} from '../../core/progression/aomoriKodamaru';
import { AOMORI_FINAL_BATTLE, AOMORI_FESTIVAL_BATTLE, aomoriStoryActive } from './aomoriChapter';
import { aomoriKagurabiPhase } from '../../core/progression/aomoriKagurabi';
import type { ContentIndex } from '../../core/content/loader';
import type { Area } from '../../core/content/schemas';
import { midBossFlag, regionBossDefeated } from '../../core/progression/route';
import { canChallengeIslandBoss } from '../../core/progression/island';
import { missionStatus, missionsFor } from '../../core/progression/town';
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
  /** タイル番号をキーにした地域ボス。 */
  bosses: ReadonlyMap<number, { regionId: string; boss: { tile: number } }>;
  gates: ReadonlyMap<number, { tile: number; between: [string, string] }>;
  blocked: ReadonlySet<number>;
  transitions: ReadonlyMap<number, { map: string }>;
  locked(tile: number): boolean;
  areaBoss: { tile: number } | null;
  midBoss?: { tile: number } | null;
  links: Iterable<[number, InterPrefectureLink]>;
  player: [number, number];
  width: number;
  aomoriNaming?: boolean;
  aomoriMusubiGrass?: number;
  aomoriOrchard?: number;
  aomoriBridge?: number;
  aomoriSakura?: number;
  aomoriWoodshop?: number;
  aomoriLantern?: number;
  aomoriForest?: number;
  aomoriTowadaLookout?: number;
  aomoriTowadaHimemasu?: number;
  aomoriTowadaLegend?: number;
  aomoriNenokuchi?: number;
  aomoriChoshiFalls?: number;
  aomoriMossLog?: number;
  regionAt?(x: number, y: number): string | null;
  passable?(from: [number, number], delta: [number, number]): boolean;
  tracked?: { areaId: string; id: string; regionId?: string } | null;
}

function gateExit(input: GuidanceInput, destination: string): number | undefined {
  const [fromX, fromY] = input.player;
  const directions: [number, number][] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  for (const delta of directions) {
    const [x, y] = [fromX + delta[0], fromY + delta[1]];
    if (input.regionAt?.(x, y) === destination && input.passable?.(input.player, delta))
      return y * input.width + x;
  }
}

/** Guide destinations use the same authored Tiled points as the field. */
export function aomoriGuidePoints(mapKey: string, map: Phaser.Tilemaps.Tilemap, travel?: HTMLElement) {
  const width = map.width;
  if (mapKey !== 'aomori-field') return { width };
  const objects = map.getObjectLayer('objects')?.objects;
  const tileFor = (name: string) => {
    const point = objects?.find((object) => object.name === name);
    if (point?.x === undefined || point.y === undefined) return;
    return Math.floor(point.y / map.tileHeight) * map.width + Math.floor(point.x / map.tileWidth);
  };
  return {
    width,
    aomoriNaming: Boolean(travel?.querySelector('.nq-story-name')),
    aomoriMusubiGrass: tileFor('guide.aomori.musubi-grass'),
    aomoriOrchard: tileFor('story.hirosaki.9'),
    aomoriBridge: tileFor('story.hirosaki.11'),
    aomoriSakura: tileFor('story.hirosaki.32'),
    aomoriWoodshop: tileFor('story.shirakami.28'),
    aomoriLantern: tileFor('story.shirakami.13'),
    aomoriForest: tileFor('story.shirakami.30'),
    aomoriTowadaLookout: tileFor('story.towada.40'),
    aomoriTowadaHimemasu: tileFor('story.towada.41'),
    aomoriTowadaLegend: tileFor('story.towada.42'),
    aomoriNenokuchi: tileFor('story.towada.47'),
    aomoriChoshiFalls: tileFor('story.oirase.49'),
    aomoriMossLog: tileFor('story.oirase.50'),
  };
}

function unlockedTransitionTo(input: GuidanceInput, map: string | undefined): number | undefined {
  for (const [tile, transition] of input.transitions) {
    if (transition.map === map && !input.locked(tile)) return tile;
  }
  return undefined;
}

/** 実在する入口と進行状態だけを使い、HUD向けの目的と方向を選ぶ。 */
export function resolveQuestGuidance(input: GuidanceInput): {
  direction: QuestDirection | 'map' | 'none';
  forceArrow?: boolean;
  label: string;
  marker?: { x: number; y: number; angle: number };
  target?: [number, number];
} | null {
  const { game, content, area, kind } = input;
  if (!game || !content || !area || !input.active || !(game.progress.counters['story.prologue'] ?? 0))
    return null;
  const tracked = input.tracked?.areaId === area.id ? input.tracked : null;
  if (tracked) {
    let target: number | undefined;
    let label = '';
    let valid = false;
    let needsField = false;
    const boss = /^region-boss:(\d+):(\d+)$/.exec(tracked.id);
    if (boss) {
      const x = Number(boss[1]),
        y = Number(boss[2]);
      const wanted = y * input.width + x;
      const found = input.bosses.get(wanted);
      const midBoss = input.midBoss?.tile === wanted;
      const defeated = tracked.regionId
        ? regionBossDefeated(game.progress, area.id, tracked.regionId)
        : game.progress.eventsDone.includes(midBossFlag(area.id));
      valid = !defeated && (input.kind !== 'field' || Boolean(found) || midBoss);
      needsField = true;
      const regionName = area.regions
        .find((entry) => entry.id === tracked.regionId)
        ?.name.replace(/エリア$/, '');
      label = regionName
        ? t('field.journalRegionBoss', { region: regionName })
        : t('field.questDirection.regionBoss');
      if (input.kind === 'field' && found) {
        target =
          found.regionId === input.region
            ? wanted
            : input.region
              ? (nextRegionGate(
                  input.region,
                  [found.regionId],
                  [...input.gates.values()].map((gate) => ({ ...gate, open: !input.blocked.has(gate.tile) })),
                ) ?? undefined)
              : undefined;
      } else if (input.kind === 'field' && midBoss && input.bosses.size === 0) {
        target = wanted;
      }
    } else if (tracked.id === 'area-dungeon' && !game.progress.areaSigns.includes(area.id)) {
      needsField = input.kind !== 'dungeon';
      label = t('field.questDirection.dungeon');
      if (input.kind === 'field') target = unlockedTransitionTo(input, area.mapKeys?.dungeon);
      else if (input.kind === 'dungeon') target = input.areaBoss?.tile;
      valid = input.kind !== 'field' || target !== undefined;
    } else {
      const mission = missionsFor(area, content.monsters, content.items, {
        defeat: (name, n) => t('field.missionDefeat', { name, n }),
        collect: (item, n) => t('field.missionCollect', { item, n }),
      }).find((entry) => entry.id === tracked.id);
      if (mission) {
        const status = missionStatus(game, mission);
        valid = status === 'accepted' || status === 'ready';
        label = status === 'ready' ? t('field.journalReport') : mission.title;
        needsField = status === 'ready' && input.kind !== 'town';
        if (status === 'ready' && input.kind === 'field')
          target = unlockedTransitionTo(input, area.mapKeys?.town);
      }
    }
    if (valid) {
      if (target === undefined && input.kind !== 'field' && needsField) {
        target = unlockedTransitionTo(input, area.mapKeys?.field);
      }
      if (target !== undefined) {
        const at: [number, number] = [target % input.width, Math.floor(target / input.width)];
        const direction = directionToTile(input.player, at);
        const marker = guidanceMarker(input.player, at);
        if (direction && marker) return { direction, label, marker, target: at };
      }
      return { direction: 'none', label };
    }
  }
  if (area.id === 'aomori' && aomoriStoryActive(game) && !game.progress.areaSigns.includes('aomori')) {
    const flags = game.progress.eventsDone;
    const revisitTown =
      flags.includes(AOMORI_FINAL_BATTLE) ||
      (regionBossDefeated(game.progress, 'aomori', 'oma') && !flags.includes(AOMORI_FESTIVAL_BATTLE));
    if (revisitTown && kind === 'town')
      return { direction: 'none', label: t('field.aomoriRoute.guideSquare') };
    if (revisitTown && kind === 'dungeon')
      return { direction: 'none', label: t('field.aomoriRoute.guideReturn') };
    if (kind === 'field') {
      const gate = [...input.gates.values()].find(
        ({ between }) => between.includes('hirosaki') && between.includes('sannai'),
      )?.tile;
      const rival = game.progress.counters['story.aomori.riku'];
      let tile: number | undefined;
      let label = '';
      let signLabel: string | undefined;
      if (revisitTown) {
        tile = [...input.transitions].find(([, entry]) => entry.map === 'aomori-town')?.[0];
        label = t('field.aomoriRoute.guideReturn');
      } else if (input.aomoriNaming) {
        return { direction: 'none', label: t('field.aomoriRoute.guideName') };
      } else if (aomoriMusubiPending(game)) {
        tile = input.aomoriMusubiGrass;
        label = t('field.aomoriRoute.guideGrass');
      } else if (aomoriPlazaPending(game)) {
        tile = gate;
        label = t(rival === 1 ? 'field.aomoriRoute.guideRematch' : 'field.aomoriRoute.guidePlaza');
      } else if (
        rival === 2 &&
        !flags.includes('story.aomori.9') &&
        !regionBossDefeated(game.progress, area.id, 'hirosaki')
      ) {
        tile = input.aomoriOrchard;
        label = t('field.aomoriRoute.guideOrchard');
      } else if (
        rival === 2 &&
        flags.includes('story.aomori.9') &&
        !flags.includes('story.aomori.11') &&
        !regionBossDefeated(game.progress, area.id, 'hirosaki')
      ) {
        tile = input.aomoriBridge;
        label = t('field.hirosakiBridge.guide');
        signLabel = t('field.hirosakiBridge.sign');
      } else if (
        rival === 2 &&
        !flags.includes('story.aomori.32') &&
        !regionBossDefeated(game.progress, area.id, 'hirosaki')
      ) {
        tile = input.aomoriSakura;
        label = t('field.hirosakiSakura.guide');
        signLabel = t('field.hirosakiSakura.sign');
      }
      if (
        !label &&
        regionBossDefeated(game.progress, area.id, 'hirosaki') &&
        !regionBossDefeated(game.progress, area.id, 'shirakami') &&
        !flags.includes('story.aomori.13')
      ) {
        const hasShade = flags.includes('story.aomori.28');
        label = t(hasShade ? 'field.nishimeya.guideLantern' : 'field.nishimeya.guideWood');
        const nextGate =
          input.region && input.region !== 'shirakami'
            ? nextRegionGate(
                input.region,
                ['shirakami'],
                [...input.gates.values()].map(({ tile, between }) => ({
                  tile,
                  between,
                  open: !input.blocked.has(tile),
                })),
              )
            : null;
        tile = nextGate ?? (hasShade ? input.aomoriLantern : input.aomoriWoodshop);
        signLabel =
          nextGate == null ? t(hasShade ? 'field.nishimeya.lanternSign' : 'field.nishimeya.woodSign') : label;
      }
      if (
        !label &&
        flags.includes('story.aomori.13') &&
        regionBossDefeated(game.progress, area.id, 'hirosaki') &&
        !regionBossDefeated(game.progress, area.id, 'shirakami')
      ) {
        if (!flags.includes('story.aomori.30')) {
          tile = input.aomoriForest;
          label = t('field.shirakamiForest.guide');
          signLabel = t('field.shirakamiForest.sign');
        } else if (input.region === 'shirakami') {
          tile = [...input.bosses.values()].find(({ regionId }) => regionId === 'shirakami')?.boss.tile;
          label = t('field.shirakamiForest.bossGuide');
        }
      }
      if (
        !revisitTown &&
        (input.region === 'shirakami' || input.region === 'hirosaki') &&
        regionBossDefeated(game.progress, area.id, 'shirakami') &&
        !regionBossDefeated(game.progress, area.id, 'towada')
      ) {
        const both = regionBossDefeated(game.progress, area.id, 'hirosaki');
        const inForest = input.region === 'shirakami';
        if (both || inForest) {
          const destination = inForest ? 'shirakami' : 'towada';
          tile = [...input.gates.values()].find(
            ({ between }) => between.includes('hirosaki') && between.includes(destination),
          )?.tile;
          if (tile === input.player[1] * input.width + input.player[0])
            tile = gateExit(input, inForest ? 'hirosaki' : 'towada') ?? tile;
          label = t(`field.aomoriTowada.${inForest ? (both ? 'viaHirosaki' : 'hirosaki') : 'gate'}`);
          signLabel = label;
        }
      }
      if (!label && input.region === 'towada' && !regionBossDefeated(game.progress, area.id, 'towada')) {
        const activity = [
          { id: 40, tile: input.aomoriTowadaLookout, name: 'lookout' },
          { id: 41, tile: input.aomoriTowadaHimemasu, name: 'himemasu' },
          { id: 42, tile: input.aomoriTowadaLegend, name: 'legend' },
        ].find(({ id, tile }) => tile !== undefined && !flags.includes(`story.aomori.${id}`));
        if (activity) {
          tile = activity.tile;
          label = t(`field.aomoriTowada.${activity.name}`);
          signLabel = t(`field.aomoriTowada.${activity.name}Sign`);
        } else if ([40, 41, 42].every((id) => flags.includes(`story.aomori.${id}`))) {
          tile = [...input.bosses.values()].find(({ regionId }) => regionId === 'towada')?.boss.tile;
          if (tile !== undefined) {
            label = t('field.aomoriTowada.shore');
            signLabel = t('field.aomoriTowada.shoreTalk');
          }
        }
      }
      if (!label && input.region === 'towada' && regionBossDefeated(game.progress, area.id, 'towada')) {
        const gate = [...input.gates.values()].find(
          ({ between }) => between.includes('towada') && between.includes('oirase'),
        );
        if (gate) {
          const visited = flags.includes('story.aomori.47');
          tile = visited ? gate.tile : (input.aomoriNenokuchi ?? gate.tile);
          label = t(visited ? 'field.aomoriTowada.oiraseGate' : 'field.aomoriTowada.nenokuchi');
          signLabel = label;
        }
      }
      if (!label && input.region === 'oirase' && !regionBossDefeated(game.progress, area.id, 'oirase')) {
        const activity = [
          { id: 49, tile: input.aomoriChoshiFalls, name: 'choshiFalls', sign: 'choshiSign' },
          { id: 50, tile: input.aomoriMossLog, name: 'mossLog', sign: 'mossSign' },
        ].find(({ id, tile }) => tile !== undefined && !flags.includes(`story.aomori.${id}`));
        if (activity) {
          tile = activity.tile;
          label = t(`field.aomoriOirase.${activity.name}`);
          signLabel = t(`field.aomoriOirase.${activity.sign}`);
        }
      }
      if (tile !== undefined) {
        const target: [number, number] = [tile % input.width, Math.floor(tile / input.width)];
        const direction = directionToTile(input.player, target);
        const marker = guidanceMarker(input.player, target);
        return direction && marker
          ? { direction, label, marker, target, ...(signLabel ? { forceArrow: true } : {}) }
          : { direction: 'none', label: signLabel ?? label, target };
      }
      if (label) return { direction: 'none', label };
    }
  }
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
          : area.id === 'aomori' && boss.regionId === 'sannai' && aomoriKodamaruPhase(game) === 'rescue'
            ? t('field.aomoriOpening.sannaiGoal')
            : area.id === 'aomori' && aomoriIzumikoPhase(game) === 'rescue'
              ? t('field.aomoriRoute.guideIzumiko')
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
          : area.id === 'aomori' && input.region === 'sannai' && aomoriKodamaruPhase(game) === 'following'
            ? t('field.aomoriOpening.sannaiFollowGoal')
            : t('field.questDirection.regionBoss');
    } else if (input.bosses.size === 0) {
      tile = unlockedTransitionTo(input, area.mapKeys?.dungeon);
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
    tile = unlockedTransitionTo(input, area.mapKeys?.field);
    label = t('field.questDirection.outside');
  }
  if (tile === undefined) return null;
  const target: [number, number] = [tile % input.width, Math.floor(tile / input.width)];
  const direction = directionToTile(input.player, target);
  const marker = guidanceMarker(input.player, target);
  return direction && marker ? { direction, label, marker, target } : { direction: 'none', label, target };
}
