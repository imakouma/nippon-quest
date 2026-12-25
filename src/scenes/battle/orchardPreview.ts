import type { GameState } from '../../core/state/schema';
import type { ContentIndex } from '../../core/content/loader';
import { chooseStoryCompanion } from '../../core/progression/storyCompanion';
import { bagContext, stowNewMonster } from '../../core/progression/bag';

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
