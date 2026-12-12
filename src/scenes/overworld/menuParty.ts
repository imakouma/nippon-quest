import { statsAtLevel } from '../../core/battle/factory';
import { battleCompanionDefinitions, heroFromGameState } from '../../core/battle/setup';
import type { ContentIndex } from '../../core/content/loader';
import { bagMonsterUids, MAX_COMPANIONS } from '../../core/progression/bag';
import type { GameState } from '../../core/state/schema';
import { monsterMenuArtUrl } from '../../rendering/menuArt';
import type { MenuPartyMember } from '../../shared/menuModel';

export function menuParty(
  game: GameState | undefined,
  content: ContentIndex,
  heroArt: () => string,
): MenuPartyMember[] {
  if (!game) return [];
  const carried = bagMonsterUids(game).slice(0, MAX_COMPANIONS);
  const hero = heroFromGameState(game, content);
  return [
    { id: hero.id, name: hero.name, art: heroArt(), hp: hero.hp, maxHp: hero.stats.hp },
    ...battleCompanionDefinitions(game, content.monsters, carried).map(({ companion, definition }) => {
      const { hp } = statsAtLevel(definition.baseStats, definition.growth, companion.level);
      return {
        id: companion.uid,
        name: companion.nickname || definition.name,
        art: monsterMenuArtUrl(definition),
        hp,
        maxHp: hp,
      };
    }),
  ];
}
