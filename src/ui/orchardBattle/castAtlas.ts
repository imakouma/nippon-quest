import { aomoriOpponents } from '../../rendering/orchardBattle/aomoriCast';
import { eastPages, eastPortraitForms } from '../../rendering/orchardBattle/eastRoster';
import { westPages, westForms } from '../../rendering/orchardBattle/westRoster';
import { regalia } from '../../rendering/orchardBattle/bossRegalia';
import regaliaSheet from './regalia.webp';
import aomoriSheet from './cast.webp';

// Rendered from the battle meshes by scripts/render-orchard-picker.mjs.
// Lists share these sheets rather than allocating a WebGL context per entry.
const sheets = import.meta.glob<string>(['./west/*.webp', './east/*.webp'], {
  eager: true,
  import: 'default',
  query: '?url',
});

export const castPages = [
  { area: 'aomori', region: 'tohoku', ids: aomoriOpponents, columns: 6, rows: 5, sheet: 'east' as const },
  ...eastPages.map((page) => ({ ...page, sheet: 'east' as const })),
  ...westPages.map((page) => ({ ...page, sheet: 'west' as const })),
];

export function cell(index: number, columns: number, rows: number) {
  const x = ((index % columns) * 100) / Math.max(1, columns - 1);
  const y = (Math.floor(index / columns) * 100) / Math.max(1, rows - 1);
  return { backgroundPosition: x + '% ' + y + '%' };
}

const portraits = new Map<
  string,
  { backgroundImage: string; backgroundSize: string; backgroundPosition: string }
>();
function register(ids: string[], columns: number, rows: number, url?: string) {
  if (!url) return;
  const backgroundImage = 'url(' + url + ')';
  const backgroundSize = columns * 100 + '% ' + rows * 100 + '%';
  ids.forEach((id, index) => {
    portraits.set(id, { ...cell(index, columns, rows), backgroundImage, backgroundSize });
  });
}
for (const { area, sheet, ids, columns, rows } of castPages) {
  register(ids, columns, rows, area === 'aomori' ? aomoriSheet : sheets['./' + sheet + '/' + area + '.webp']);
}
const phases = Object.keys(regalia).sort();
register(phases, 11, Math.ceil(phases.length / 11), regaliaSheet);
register(eastPortraitForms, 6, 4, sheets['./east/forms.webp']);
register(
  westForms.map((id) => id + '.p0'),
  6,
  5,
  sheets['./west/forms.webp'],
);

export function castPortrait(id: string) {
  return portraits.get(id);
}
