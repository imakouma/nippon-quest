import type { BattleSummary } from '../../core/progression/battleResult';
import type { ContentIndex } from '../../core/content/loader';
import type { GameState } from '../../core/state/schema';
import { monsterMenuArtUrl } from '../../rendering/menuArt';
import { monsterCatalog } from '../overworld/catalogs';

/** 図鑑への初登録と仲間化が同じ戦闘で確定したときだけ表示する。 */
export function shouldCelebrateNewRecruit(
  outcome: BattleSummary['outcome'],
  monsterId: string,
  knownMonsters: readonly string[],
): boolean {
  return outcome === 'recruited' && !knownMonsters.includes(monsterId);
}

export interface DexPageSlot {
  id: string;
  number: number;
  known: boolean;
  target: boolean;
}

export function buildDexPage<Entry extends { known: boolean }>(
  entries: readonly Entry[],
  targetId: string,
  idOf: (entry: Entry) => string,
) {
  let index = -1;
  let before = 0;
  for (const [position, entry] of entries.entries()) {
    if (entry.known) before++;
    if (index < 0 && idOf(entry) === targetId) index = position;
  }
  if (index < 0 || entries[index]!.known) return null;
  const first = Math.floor(index / 6) * 6;
  return {
    before,
    after: before + 1,
    total: entries.length,
    slots: entries.slice(first, first + 6).map((entry, offset): DexPageSlot => {
      const id = idOf(entry);
      return { id, known: entry.known, number: first + offset + 1, target: id === targetId };
    }),
  };
}

/** 図鑑と同じ順番・発見数から、登録前のページを組み立てる。 */
export function prepareNewDexCelebration(
  outcome: BattleSummary['outcome'],
  monsterId: string,
  game: GameState,
  content: ContentIndex,
) {
  if (!shouldCelebrateNewRecruit(outcome, monsterId, game.dex.monsters)) return null;
  const catalog = monsterCatalog(content, game, false);
  const page = buildDexPage(catalog, monsterId, ({ m }) => m.id);
  if (!page) return null;
  return {
    ...page,
    slots: page.slots.map((slot) => {
      const monster = content.monsters.get(slot.id);
      return {
        ...slot,
        art: monster && (slot.known || slot.target) ? monsterMenuArtUrl(monster) : undefined,
      };
    }),
  };
}
