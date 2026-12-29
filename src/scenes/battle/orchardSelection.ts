import { isLocalDevelopmentUrl } from '../../core/localDevelopment';
import type { BackdropKind } from '../../rendering/battle/pixelArt';
import { STARTER_HAIR_COLOR_COUNT, STARTER_HAIR_STYLE_COUNT } from '../../shared/haruAppearance';

// The order is shared with the contact sheet produced by render-orchard-picker.mjs.
export const previewGrounds = [
  'field',
  'farm',
  'forest',
  'mountain',
  'shore',
  'beach',
  'dungeon',
  'boss',
] as const satisfies readonly BackdropKind[];

export function isOrchardPreview(url: URL, dev: boolean) {
  return (
    isLocalDevelopmentUrl(url, dev) &&
    url.searchParams.get('debug') === 'battle' &&
    url.searchParams.get('battleView') === '3d'
  );
}

/** Restrict the disposable equipment tour to the same two local scenes as the barber. */
export function equipmentPreview(url: URL) {
  if (!isLocalDevelopmentUrl(url, false) || url.searchParams.get('look') !== 'equipment') return false;
  return url.searchParams.get('debug') === 'field' || isOrchardPreview(url, false);
}

/** Reproduce the Aomori barber trial without reading or changing a player's slot. */
export function barberPreview(url: URL) {
  if (!isLocalDevelopmentUrl(url, false) || url.searchParams.get('look') !== 'barber') return;
  if (url.searchParams.get('debug') !== 'field' && !isOrchardPreview(url, false)) return;
  return {
    hairStyle: STARTER_HAIR_STYLE_COUNT,
    hair: STARTER_HAIR_COLOR_COUNT,
    skin: 5,
    cloth: 7,
    eyes: 1,
    eyeColor: 7,
    faceShape: 1,
  };
}

export function arenaForPreview(url: URL, dev: boolean) {
  if (!isOrchardPreview(url, dev)) return;
  return previewGrounds.find((kind) => kind === url.searchParams.get('arena'));
}

/** A clean debug launch keeps the party, level and grade, never one-shot startup actions. */
export function previewBattleUrl(current: URL, opponent: string, arena: BackdropKind) {
  const url = new URL(current.pathname, current.origin);
  const params = url.searchParams;
  params.set('debug', 'battle');
  params.set('battleView', '3d');
  if (barberPreview(current)) params.set('look', 'barber');
  if (equipmentPreview(current)) {
    params.set('look', 'equipment');
    const gear = current.searchParams.get('gear');
    if (gear !== null) params.set('gear', gear);
  }
  for (const key of ['party', 'lv', 'grade']) {
    const value = current.searchParams.get(key);
    if (value) params.set(key, value);
  }
  params.set('enemy', opponent);
  params.set('arena', arena);
  if (arena === 'dungeon') params.set('zone', 'dungeon');
  else if (arena !== 'boss') params.set('ground', arena === 'field' ? 'grass' : arena);
  return url;
}
