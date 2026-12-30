import type { ContentIndex } from '../../core/content/loader';
import type { Area, Item, Monster, Motif } from '../../core/content/schemas';
import type { GameState } from '../../core/state/schema';
import { STORY_COMPANION_IDS } from '../../core/progression/storyCompanion';
import { specialtyKnown } from '../../core/progression/specialty';
import { GEOGRAPHIC_AREA_ORDER } from './geography';

export interface SpecialtyEntry {
  area: Area;
  motif: Motif;
  itemId: string;
  item?: Item;
  known: boolean;
}

export const isSpecialtyMotif = (motif: Motif): boolean => motif.kind === 'food' || motif.kind === 'craft';

/** 図鑑の県順。ストーリー順ではなく北海道から沖縄へ北→南。 */
export function geographicAreaOrder(content: ContentIndex): string[] {
  return [...new Set([...GEOGRAPHIC_AREA_ORDER, ...content.areas.keys()])];
}

/** 発見状況を含む特産品図鑑の表示元データ。 */
export function specialtyCatalog(
  content: ContentIndex,
  game: GameState,
  revealAll: boolean,
): SpecialtyEntry[] {
  const out: SpecialtyEntry[] = [];
  const areas = geographicAreaOrder(content).flatMap((id) => content.areas.get(id) ?? []);
  for (const area of areas)
    for (const motif of area.motifs) {
      if (!isSpecialtyMotif(motif)) continue;
      const itemId = `${area.id}-${motif.id}`;
      const known =
        revealAll || specialtyKnown(game, area.id, motif.id, itemId) || (game.inventory[itemId] ?? 0) > 0;
      out.push({ area, motif, itemId, item: content.items.get(itemId), known });
    }
  return out;
}

/** 発見状況を含むモンスター図鑑の表示元データ。 */
// Reserve the same discovery numbers for the starters' two planned forms.
// The entries stay unknown until their own content and model ship.
export const plannedEvolutionForms = new Map<string, string[]>(
  STORY_COMPANION_IDS.map((id) => [id, [id + '-stage-2', id + '-stage-3']]),
);

export function monsterCatalog(
  content: ContentIndex,
  game: GameState,
  revealAll: boolean,
): Array<{ m: Monster; known: boolean; planned?: boolean }> {
  const order = geographicAreaOrder(content);
  const areaRanks = new Map(order.map((areaId, index) => [areaId, index]));
  const rank = (monster: Monster) => areaRanks.get(monster.area) ?? order.length;
  const seen = new Set([...game.dex.monsters, ...game.party.owned.map((owned) => owned.monsterId)]);
  const monsters = [...content.monsters.values()].sort(
    (a, b) => rank(a) - rank(b) || Number(a.isBoss) - Number(b.isBoss),
  );
  const evolutionTargets = new Set(monsters.flatMap((monster) => monster.evolution?.to ?? []));
  const ordered = new Map<string, Monster>();
  const appendFamily = (start: Monster) => {
    let monster: Monster | undefined = start;
    while (monster && !ordered.has(monster.id)) {
      ordered.set(monster.id, monster);
      monster = monster.evolution ? content.monsters.get(monster.evolution.to) : undefined;
    }
  };
  // 御三家は火・水・木の順に、進化形も含めて図鑑の先頭に並べる。
  for (const id of STORY_COMPANION_IDS) {
    const starter = content.monsters.get(id);
    if (starter) appendFamily(starter);
  }
  for (const monster of monsters) {
    if (!evolutionTargets.has(monster.id)) appendFamily(monster);
  }
  for (const monster of monsters) appendFamily(monster);
  return [...ordered.values()].flatMap((monster) => [
    { m: monster, known: revealAll || seen.has(monster.id) },
    ...(plannedEvolutionForms.get(monster.id) ?? [])
      .filter((id) => !content.monsters.has(id))
      .map((id) => ({
        m: { ...monster, id },
        known: false,
        planned: true,
      })),
  ]);
}
