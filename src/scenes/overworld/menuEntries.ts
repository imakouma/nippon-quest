import weights from '../../../content/character-weights.json';
import { resolveCharacterBodySize } from '../../core/content/characterBodySizes';
import type { ContentIndex } from '../../core/content/loader';
import type { Item, Monster, Motif } from '../../core/content/schemas';
import { canUse, EQUIP_SLOTS, equipSetProgress, isEquip } from '../../core/progression/inventory';
import { monsterSize } from '../../core/progression/bag';
import { specialtyTreasureBonus } from '../../core/progression/specialty';
import type { GameState } from '../../core/state/schema';
import type { QuestionBank } from '../../questions/engine';
import type { MenuEntry, MenuHomeKey, MenuTab } from '../../shared/menuModel';
import { t, tOpt } from '../../ui/i18n';
import { existingAssetUrl } from '../../rendering/assetCatalog';
import { itemIconUrl } from '../../rendering/itemIcons';
import { monsterCatalog, plannedEvolutionForms, specialtyCatalog } from './catalogs';
import { dexRegionOf } from './geography';

type HeroStats = {
  hp: number;
  mp: number;
  scienceAtk: number;
  humanitiesAtk: number;
  scienceDef: number;
  humanitiesDef: number;
  spd: number;
  wis: number;
};
type MenuView = { entries: MenuEntry[]; summary?: string; empty: string };
type HeroLook = GameState['player']['appearance'];

const MOTIF_KIND_KEY: Record<Motif['kind'], string> = {
  landmark: 'field.motifLandmark',
  food: 'field.motifFood',
  craft: 'field.motifCraft',
  nature: 'field.motifNature',
  festival: 'field.motifFestival',
  history: 'field.motifHistory',
};

export const motifKindLabelKey = (kind: Motif['kind']): string => MOTIF_KIND_KEY[kind];

const STAT_LABELS: Readonly<Record<string, string>> = {
  hp: 'field.statHp',
  mp: 'field.statMp',
  scienceAtk: 'field.statScienceAtk',
  humanitiesAtk: 'field.statHumanitiesAtk',
  scienceDef: 'field.statScienceDef',
  humanitiesDef: 'field.statHumanitiesDef',
  spd: 'field.statSpd',
  wis: 'field.statWis',
};

export function adjacencyBonusText(bonus: { name: string; stat: string }): string {
  return t('field.bagAdjacencyBonus', {
    name: bonus.name,
    stat: t(STAT_LABELS[bonus.stat] ?? bonus.stat),
  });
}

export function itemStatRows(item: Item): { label: string; value: string }[] {
  return Object.entries(item.stats ?? {})
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]))
    .map(([key, value]) => ({
      label: STAT_LABELS[key] ? t(STAT_LABELS[key]) : key.toUpperCase(),
      value: `${value >= 0 ? '+' : ''}${value}`,
    }));
}

export function itemStatText(item: Item): string {
  return itemStatRows(item)
    .map(({ label, value }) => `${label}${value}`)
    .join('　');
}

export const MP_FULL_RESTORE = 999;

/** どうぐの「つかう」効果の表示行（HP かいふく・MP かいふく）。バッグ・おみせで 共通に使う。 */
export function itemUseEffectLines(item: Item): string[] {
  const lines: string[] = [];
  if (item.use?.heal) lines.push(t('field.bagHeal', { n: item.use.heal }));
  if (item.use?.mp) {
    lines.push(item.use.mp >= MP_FULL_RESTORE ? t('field.bagMpFull') : t('field.bagMp', { n: item.use.mp }));
  }
  return lines;
}

export function itemKindLabel(item: Item): string {
  if (item.kind === 'consumable') return t('field.itemKindTool');
  if (item.kind === 'material') return t('field.itemKindMaterial');
  if (item.kind === 'key') return t('field.itemKindKey');
  return t('field.itemKindEquip', { slot: t(`slots.${item.kind}`) });
}

/** セットそうびの行。そろったら効果と由来の説明を表示する。 */
function setLines(content: ContentIndex, gs: GameState, item: Item): string[] {
  const set = item.setId ? content.sets.get(item.setId) : undefined;
  if (!set) return [];
  const { have, total, complete } = equipSetProgress(set, gs.player.equipment);
  return complete
    ? [t('field.equipSetDone', { name: set.name }), set.bonus.description]
    : [t('field.equipSetProgress', { name: set.name, have, total })];
}

export const LOOK_PARTS: readonly { part: keyof HeroLook; key: string }[] = [
  { part: 'hair', key: 'lookHair' },
  { part: 'hairStyle', key: 'lookHairStyle' },
  { part: 'eyes', key: 'lookEyes' },
  { part: 'eyeColor', key: 'lookEyeColor' },
  { part: 'faceShape', key: 'lookFaceShape' },
  { part: 'skin', key: 'lookSkin' },
  { part: 'cloth', key: 'lookCloth' },
];

export function menuTabs(mistakeCount: number): {
  key: MenuHomeKey;
  label: string;
  icon: string;
  count?: string;
  group?: string;
}[] {
  return [
    { key: 'roadmap', label: t('field.tabRoadmap'), icon: 'star' },
    {
      key: 'mistakes',
      label: t('field.tabMistakes'),
      icon: 'cmd-scan',
      count: String(mistakeCount),
    },
    { key: 'monsters', label: t('field.dexGroup'), icon: 'boss' },
    { key: 'party', label: t('field.bagTitle'), icon: 'cmd-item' },
    { key: 'skills', label: t('field.skillMenu'), icon: 'star' },
    { key: 'specialties', label: t('field.tabSpecialties'), icon: 'star' },
  ];
}

export function mistakeMenu(content: ContentIndex, gs: GameState, bank?: QuestionBank): MenuView {
  const entries = gs.learning.mistakes
    .map((id): MenuEntry | null => {
      const question = bank?.get(id);
      if (!question) return null;
      const payload = question.payload as Record<string, unknown>;
      const prompt = typeof payload.prompt === 'string' ? payload.prompt : question.id;
      return {
        key: question.id,
        name: prompt,
        known: true,
        right: t('field.mistakeGrade', { n: question.grade }),
        sub: t(`subjects.${question.subject}`),
        lines: [
          t('field.mistakeUnit', { unit: content.units.get(question.unit)?.name ?? question.unit }),
          t('field.mistakeType', { type: question.type }),
        ],
        blurb: question.explanation ?? t('field.mistakeNoExplanation'),
      };
    })
    .filter((entry): entry is MenuEntry => entry !== null);
  return {
    entries,
    summary: t('field.mistakeSummary', { n: entries.length }),
    empty: t('field.mistakeEmpty'),
  };
}

export function bagMenu(
  content: ContentIndex,
  gs: GameState,
  stats: HeroStats,
  statText: (item: Item) => string,
  kindLabel: (item: Item) => string,
): MenuView {
  const order = ['consumable', 'weapon', 'head', 'chest', 'legs', 'feet', 'material', 'key'];
  const max = { hp: stats.hp, mp: stats.mp };
  const entries = Object.entries(gs.inventory)
    .filter(([id, count]) => count > 0 && content.items.has(id))
    .map(([id, count]) => ({ item: content.items.get(id)!, count }))
    .sort((a, b) => order.indexOf(a.item.kind) - order.indexOf(b.item.kind))
    .map(({ item, count }): MenuEntry => {
      const lines = [t('field.townHave', { n: count })];
      lines.push(...itemUseEffectLines(item));
      if (isEquip(item) && item.stats) lines.push(statText(item));
      if (isEquip(item)) lines.push(...setLines(content, gs, item));
      return {
        key: item.id,
        name: item.name,
        icon: itemIconUrl(item),
        known: true,
        right: t('battle.itemCount', { n: count }),
        sub: kindLabel(item),
        lines,
        blurb: item.blurb,
        action: isEquip(item)
          ? { label: t('field.bagEquip'), ok: true }
          : item.kind === 'consumable' && item.use
            ? { label: t('field.bagUse'), ok: canUse(gs, item, max) }
            : null,
      };
    });
  return {
    entries,
    summary: t('field.menuHp', { hp: gs.player.hp, max: stats.hp, gold: gs.player.gold }),
    empty: t('field.bagEmpty'),
  };
}

export function equipmentMenu(
  content: ContentIndex,
  gs: GameState,
  stats: HeroStats,
  statText: (item: Item) => string,
): MenuView {
  const entries = EQUIP_SLOTS.map((slot): MenuEntry => {
    const id = gs.player.equipment[slot];
    const item = id ? content.items.get(id) : undefined;
    return {
      key: `slot:${slot}`,
      name: item ? item.name : t('field.equipNone'),
      icon: item ? itemIconUrl(item) : undefined,
      known: true,
      right: t(`slots.${slot}`),
      sub: t('field.equipSlot', { slot: t(`slots.${slot}`) }),
      lines: item
        ? [statText(item), ...setLines(content, gs, item)].filter(Boolean)
        : [t('field.equipEmptyHint')],
      blurb: item?.blurb,
      action: item ? { label: t('field.bagUnequip'), ok: true } : null,
    };
  });
  return {
    entries,
    summary: t('field.equipStats', {
      hp: gs.player.hp,
      max: stats.hp,
      mp: gs.player.mp,
      maxMp: stats.mp,
      scienceAtk: stats.scienceAtk,
      humanitiesAtk: stats.humanitiesAtk,
      scienceDef: stats.scienceDef,
      humanitiesDef: stats.humanitiesDef,
      spd: stats.spd,
      wis: stats.wis,
    }),
    empty: t('field.dexEmpty'),
  };
}

export interface MenuViewInput {
  content: ContentIndex;
  game: GameState;
  tab: MenuTab;
  getStats: () => HeroStats;
  revealAll: boolean;
  bank?: QuestionBank;
  heroArt: (look: HeroLook) => string;
  monsterArt: (monster: Monster) => string;
}

type BarberRow = MenuEntry & { appearance: HeroLook; action: { label: string; ok: boolean } | null };

/** 床屋で選べる見た目。選択中は無料表示、変更候補は料金と所持金で可否を示す。 */
export function barberRows(game: GameState, heroArt: (look: HeroLook) => string, price: number): BarberRow[] {
  const appearance = game.player.appearance;
  return LOOK_PARTS.flatMap(({ part, key }) =>
    t(`field.${key}Names`)
      .split(',')
      .map((name, index): BarberRow => {
        const look = { ...appearance, [part]: index };
        const selected = (appearance[part] ?? 0) === index;
        const affordable = game.player.gold >= price;
        // 色見本は画像不要。試着や2Dの見本に必要な分だけ歩行シートを作る。
        let art: string | undefined;
        return {
          key: `look:${part}:${index}`,
          appearance: look,
          name: t('field.lookName', { part: t(`field.${key}`), name }),
          getIcon: () => (art ??= heroArt(look)),
          known: true,
          tag: selected ? t('field.lookNow') : undefined,
          right: selected ? undefined : t('field.townPrice', { n: price }),
          sub: t(`field.${key}`),
          lines: selected ? [t('field.barberCurrent')] : [t('field.barberPrice', { n: price })],
          action: selected ? null : { label: t('field.barberChange', { n: price }), ok: affordable },
        };
      }),
  );
}

/** Scene状態を参照せず、フィールドメニューの表示モデルを組み立てる。 */
export function buildMenuView(input: MenuViewInput): MenuView {
  const { content, game, tab } = input;
  const unknown = t('field.dexUnknown');
  const areaName = (id: string) => content.areas.get(id)?.name ?? unknown;

  if (tab === 'roadmap') return { entries: [], empty: '' };
  if (tab === 'mistakes') return mistakeMenu(content, game, input.bank);

  if (tab === 'monsters') {
    const owned = new Set(game.party.owned.map((entry) => entry.monsterId));
    const monsters = monsterCatalog(content, game, input.revealAll);
    const parents = new Map(
      monsters.flatMap(({ m }) => (m.evolution ? [[m.evolution.to, m.id] as const] : [])),
    );
    const families = new Map<string, string[]>();
    for (const { m, referencePath } of monsters) {
      if (referencePath || families.has(m.id) || parents.has(m.id)) continue;
      const family = [m.id];
      let next = m.evolution?.to;
      while (next && content.monsters.has(next) && !family.includes(next)) {
        family.push(next);
        next = content.monsters.get(next)?.evolution?.to;
      }
      for (const form of plannedEvolutionForms.get(m.id) ?? []) {
        if (!content.monsters.has(form.id)) family.push(form.id);
      }
      for (const id of family) families.set(id, family);
    }
    const entries = monsters.map(({ m, known, referencePath }, index): MenuEntry => {
      const region = dexRegionOf(m.area);
      const height = resolveCharacterBodySize(m.id)?.heightCm;
      const weight = (weights as Readonly<Record<string, number>>)[m.id];
      const facts = [
        { label: t('field.dexAreaLabel'), value: areaName(m.area) },
        {
          label: t('field.dexHeightLabel'),
          value: height ? t('field.dexHeightValue', { n: height }) : unknown,
        },
        {
          label: t('field.dexWeightLabel'),
          value: weight ? t('field.dexWeightValue', { n: weight }) : unknown,
        },
        { label: t('field.dexInitialCapLabel'), value: `Lv${m.initialLevelCap}` },
        { label: t('field.dexMaximumCapLabel'), value: `Lv${content.settings.levelCaps.monsterMaximum}` },
      ];
      return {
        key: m.id,
        name: known ? m.name : unknown,
        group: region.id,
        groupLabel: t(region.nameKey),
        getIcon: referencePath ? undefined : () => input.monsterArt(m),
        bagSize: monsterSize(m.id, content.monsters),
        known,
        right: t('field.dexNo', { n: String(index + 1).padStart(3, '0') }),
        tag: owned.has(m.id) ? t('field.dexOwned') : undefined,
        monsterRecord: {
          element: m.element,
          facts: known ? facts : facts.map(({ label }) => ({ label, value: '？' })),
          family: families.get(m.id) ?? [],
          referenceSheet: referencePath && existingAssetUrl(referencePath),
        },
        lines: [],
        blurb: known ? m.dexBlurb : undefined,
        action: null,
      };
    });
    return { entries, empty: t('field.dexEmpty') };
  }

  if (tab === 'specialties') {
    const specialties = specialtyCatalog(content, game, input.revealAll);
    const treasure = specialtyTreasureBonus(game, content.areas, content.items);
    const entries = specialties.map(({ area, motif, itemId, item, known }): MenuEntry => {
      const progress = treasure.byArea.get(area.id);
      return {
        key: itemId,
        name: known ? motif.name : unknown,
        group: area.id,
        groupLabel: area.name,
        getIcon: item ? () => itemIconUrl(item) : undefined,
        known,
        tag: t(known ? 'field.treasureFound' : 'field.treasureMissing'),
        treasureSet: {
          currentArea: area.id === game.progress.currentArea,
          title: tOpt(`field.treasureSetNames.${area.id}`) ?? t('field.treasureSetName', { area: area.name }),
          activation: t('field.treasureActivation', {
            p: progress?.total ? Math.round((progress.found / progress.total) * 100) : 0,
          }),
          effect: t('field.treasureEffect', {
            p: Math.round((progress?.rate ?? 0) * 10000) / 100,
          }),
          crest: existingAssetUrl(`treasures/${area.id}.webp`),
        },
        lines: known
          ? [
              t('field.dexFrom', { area: area.name }),
              ...(item ? itemUseEffectLines(item) : []),
              t('field.townHave', { n: game.inventory[itemId] ?? 0 }),
            ]
          : [t('field.dexNotFound')],
        blurb: known ? motif.blurb : undefined,
        action: null,
      };
    });
    return { entries, empty: t('field.dexEmpty') };
  }

  const stats = input.getStats();
  if (tab === 'bag') return bagMenu(content, game, stats, itemStatText, itemKindLabel);

  return equipmentMenu(content, game, stats, itemStatText);
}
