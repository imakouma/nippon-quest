import type { GameState } from '../state/schema';
import type { Monster } from '../content/schemas';
import { bagContext, battleRosterUids, canPlace, firstFreePosition, MAX_COMPANIONS } from './bag';

export const STORY_COMPANION_EVENT = 'story.companion-chosen';
export const IWATE_ARRIVAL_COUNTER = 'story.iwate-arrival';
export const STORY_COMPANION_IDS = ['iwate-kagurabi', 'iwate-izumiko', 'iwate-kodamaru'] as const;

export type StoryCompanionId = (typeof STORY_COMPANION_IDS)[number];

export function isStoryCompanionId(id: string): id is StoryCompanionId {
  return STORY_COMPANION_IDS.includes(id as StoryCompanionId);
}

/** セーブ内で選ばれている物語の相棒。仲間の並び順には依存しない。 */
export function storyCompanionId(game: Pick<GameState, 'party'>): StoryCompanionId | null {
  const id = game.party.owned.find((monster) => isStoryCompanionId(monster.monsterId))?.monsterId;
  return id && isStoryCompanionId(id) ? id : null;
}

/** 相棒選択済みか。旧セーブでイベント印だけ／仲間だけが残った場合も重複加入を防ぐ。 */
export function hasStoryCompanion(game: Pick<GameState, 'party' | 'progress'>): boolean {
  return !!storyCompanionId(game) || game.progress.eventsDone.includes(STORY_COMPANION_EVENT);
}

/** 岩手の町の物語で選んだ限定相棒を、既存の仲間を失わずに加える。 */
export function chooseStoryCompanion(
  prev: GameState,
  monsterId: StoryCompanionId,
  now = Date.now(),
  initialLevelCap = 10,
  monsters: Map<string, Monster> = new Map(),
): GameState {
  if (storyCompanionId(prev)) return prev;

  const next = structuredClone(prev);
  const roster = battleRosterUids(prev);
  if (roster.length === MAX_COMPANIONS) {
    const last = roster[MAX_COMPANIONS - 1]!;
    next.party.team = next.party.team.filter((candidate) => candidate !== last);
    next.party.reserve = next.party.reserve.filter((candidate) => candidate !== last);
    delete next.party.bagPlacements[`mon:${last}`];
  }
  const baseUid = 'story-companion';
  let uid = baseUid;
  let suffix = 2;
  while (next.party.owned.some((monster) => monster.uid === uid)) uid = `${baseUid}#${suffix++}`;
  next.party.owned.push({ uid, monsterId, level: 1, levelCap: initialLevelCap, xp: 0 });
  next.party.activeUid = uid;
  const context = bagContext(next, { monsters });
  const key = `mon:${uid}`;
  const preferred = { x: 1, y: 0, rotated: false };
  const open = canPlace(next, key, preferred, context) ? preferred : firstFreePosition(next, key, context);
  if (open && next.party.team.length < MAX_COMPANIONS) {
    next.party.team = [uid, ...next.party.team];
    next.party.bagPlacements[key] = { ...open, rotated: open.rotated ?? false };
  } else {
    next.party.reserve = [uid, ...next.party.reserve.filter((candidate) => candidate !== uid)];
  }
  if (!next.progress.eventsDone.includes(STORY_COMPANION_EVENT)) {
    next.progress.eventsDone.push(STORY_COMPANION_EVENT);
  }
  if (!next.dex.monsters.includes(monsterId)) next.dex.monsters.push(monsterId);
  next.updatedAt = now;
  return next;
}
