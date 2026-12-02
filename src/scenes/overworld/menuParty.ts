import { partyFromGameState } from '../../core/battle/setup';
import type { ContentIndex } from '../../core/content/loader';
import type { GameState } from '../../core/state/schema';
import { monsterMenuArtUrl } from '../../rendering/menuArt';
import type { MenuPartyMember } from '../../shared/menuModel';

export function menuParty(
  game: GameState | undefined,
  content: ContentIndex,
  heroArt: () => string,
): MenuPartyMember[] {
  if (!game) return [];
  const { hero, monsters } = partyFromGameState(game, content);
  return [
    { id: hero.id, name: hero.name, art: heroArt(), hp: hero.hp, maxHp: hero.stats.hp },
    ...monsters.map((member) => {
      const definition = content.monsters.get(
        game.party.owned.find(({ uid }) => uid === member.id)?.monsterId ?? '',
      );
      return {
        id: member.id,
        name: member.name,
        art: definition && monsterMenuArtUrl(definition),
        hp: member.hp,
        maxHp: member.stats.hp,
      };
    }),
  ];
}
