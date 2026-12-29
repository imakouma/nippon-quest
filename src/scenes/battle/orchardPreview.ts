import type { GameState } from '../../core/state/schema';
import type { ContentIndex } from '../../core/content/loader';
import { chooseStoryCompanion } from '../../core/progression/storyCompanion';
import { HARU_SAMPLE_OUTFIT } from '../../shared/haruEquipmentPreview';
import { isEquip } from '../../core/progression/inventory';
import { bagContext, putEquip, stowNewMonster } from '../../core/progression/bag';

/** The optional example party is only created in an unsaved, local debug battle. */
export function previewParty(game: GameState, content: ContentIndex): GameState {
  let next = chooseStoryCompanion(game, 'iwate-kagurabi', game.updatedAt, 10, content.monsters);
  const starter = next.party.owned.find((m) => m.monsterId === 'iwate-kagurabi');
  if (starter) starter.level = 5;
  for (const monsterId of ['aomori-bunakko', 'aomori-umi-nyan']) {
    const uid = 'preview-' + monsterId;
    next.party.owned.push({ uid, monsterId, level: 5, levelCap: 10, xp: 0 });
    next = stowNewMonster(next, uid, bagContext(next, content), game.updatedAt).state;
  }
  return next;
}

/** Give the disposable local character a fitting-room inventory, using normal bag placement. */
export function previewEquipment(
  game: GameState,
  content: Pick<ContentIndex, 'items' | 'monsters'>,
  selection: string | null,
): GameState {
  let next = structuredClone(game);
  next.progress.counters['story.prologue'] = 1;
  next.progress.counters['story.aomori.first-wild'] = 2;
  next.progress.eventsDone.push('tutorial.battle-basics');
  next.progress.islandsCleared.push('tohoku');
  const ctx = bagContext(next, content);
  for (const item of content.items.values()) if (isEquip(item)) next.inventory[item.id] = 1;
  const seen = new Set<string>();
  for (const id of selection === null ? Object.values(HARU_SAMPLE_OUTFIT) : selection.split(',', 5)) {
    const item = content.items.get(id);
    if (!item || !isEquip(item) || seen.has(item.kind)) continue;
    seen.add(item.kind);
    next = putEquip(next, item, ctx, next.updatedAt).state;
  }
  return next;
}
