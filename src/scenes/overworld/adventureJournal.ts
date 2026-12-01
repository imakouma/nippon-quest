import type { Area, Item, Monster } from '../../core/content/schemas';
import { missionProgress, missionStatus, missionsFor } from '../../core/progression/town';
import type { GameState } from '../../core/state/schema';
import type { AreaMapView } from '../../ui/field/AreaMap';
import type { AdventureGoal } from '../../shared/adventureJournal';
import type { ContentIndex } from '../../core/content/loader';
import { t } from '../../ui/i18n';

export function guidanceGoalId(
  goals: AdventureGoal[],
  selected: string | null,
  label: string | undefined,
  region: string | null,
) {
  return (
    selected ??
    goals.find((goal) => goal.title === label)?.id ??
    (label === t('field.questDirection.regionBoss')
      ? goals.find((goal) => goal.regionId === region)?.id
      : undefined)
  );
}

export function journalOpenProps(
  journal: ReturnType<typeof journalMapProps>,
  openJournal: boolean,
  label: string | undefined,
  region: string | null,
  refreshHud: () => void,
) {
  return {
    ...journal,
    initialMode: openJournal ? ('goals' as const) : undefined,
    initialGoalId: openJournal
      ? guidanceGoalId(journal.goals, journal.selectedGoalId, label, region)
      : undefined,
    onSelectGoal: (id: string) => {
      journal.onSelectGoal(id);
      refreshHud();
    },
  };
}

/** The map only receives locations already known and visible in its own model. */
export function adventureGoals(input: {
  map: AreaMapView;
  area: Area;
  game: GameState;
  monsters: ReadonlyMap<string, Monster>;
  items: ReadonlyMap<string, Item>;
  text: (key: string, args?: Record<string, string | number>) => string;
}): AdventureGoal[] {
  const { map, area, game, text } = input;
  const goals: AdventureGoal[] = [];
  for (const boss of map.marks.filter((mark) => mark.kind === 'boss'))
    goals.push({
      id: `region-boss:${boss.x}:${boss.y}`,
      kind: 'boss',
      completed: false,
      regionId: boss.regionId,
      title:
        boss.regionId && area.regions.find((region) => region.id === boss.regionId)
          ? text('field.journalRegionBoss', {
              region: area.regions.find((region) => region.id === boss.regionId)!.name.replace(/エリア$/, ''),
            })
          : text('field.questDirection.regionBoss'),
      detail: text('field.journalMain'),
      at: [boss.x, boss.y],
    });
  const dungeon = map.marks.find((mark) => mark.kind === 'dungeon');
  if (dungeon && !game.progress.areaSigns.includes(area.id))
    goals.push({
      id: 'area-dungeon',
      kind: 'dungeon',
      completed: false,
      title: text('field.questDirection.dungeon'),
      detail: text('field.journalMain'),
      at: [dungeon.x, dungeon.y],
    });
  const town = map.marks.find((mark) => mark.kind === 'town');
  const missions = missionsFor(area, input.monsters, input.items, {
    defeat: (name, n) => text('field.missionDefeat', { name, n }),
    collect: (item, n) => text('field.missionCollect', { item, n }),
  });
  for (const mission of missions) {
    const status = missionStatus(game, mission);
    if (status !== 'accepted' && status !== 'ready' && status !== 'done') continue;
    const progress = missionProgress(game, mission);
    goals.push({
      id: mission.id,
      kind: mission.condition.startsWith('collect:')
        ? 'collect'
        : mission.condition.startsWith('defeat:')
          ? 'defeat'
          : 'other',
      completed: status === 'done',
      title: mission.title,
      detail:
        status === 'ready'
          ? text('field.journalReport')
          : text('field.townProgress', { n: progress.have, need: progress.need }),
      at: status === 'ready' && town ? [town.x, town.y] : null,
    });
  }
  return goals;
}

export function journalMapProps(
  map: AreaMapView,
  area: Area | undefined,
  game: GameState | undefined,
  content: ContentIndex | undefined,
  registry: { get(key: string): unknown; set(key: string, value: unknown): unknown },
) {
  const goals =
    area && game && content
      ? adventureGoals({ map, area, game, monsters: content.monsters, items: content.items, text: t })
      : [];
  const selected = registry.get('adventureGoal') as { areaId: string; id: string } | undefined;
  return {
    goals,
    selectedGoalId:
      selected &&
      selected.areaId === area?.id &&
      goals.some((goal) => goal.id === selected.id && !goal.completed)
        ? selected.id
        : null,
    onSelectGoal: (id: string) => {
      registry.set('adventureGoal', {
        areaId: area?.id,
        id,
        regionId: goals.find((goal) => goal.id === id)?.regionId,
      });
    },
  };
}
