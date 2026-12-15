import type { Model } from './geometry';
import { ringoron } from './ringoron';
import { gull, owl } from './aomoriBirds';
import { clay, cracker, lacquer, pot } from './aomoriCrafts';
import { armor, festival, knight } from './aomoriFestival';
import { beech, cherry, moss } from './aomoriForest';
import { dragon, salmon, tuna } from './aomoriSea';

// These silhouettes and palettes follow the game's batch-01 battle animation sheets.
// Build only actors that actually enter the battle, including the sea guardian's second form.
const cast = new Map<string, () => Model>([
  ['aomori-ringoron', ringoron],
  ['aomori-ringo-knight', knight],
  ['aomori-nebutan', () => festival('child')],
  ['aomori-nebuta-musha', () => festival('warrior')],
  ['aomori-nebuta-taisho', () => festival('general')],
  ['aomori-midboss-nebuta-taisho', () => festival('boss')],
  ['aomori-doguukun', () => clay(false)],
  ['aomori-dogu-jin', () => clay(true)],
  ['aomori-sakurapon', () => cherry(false)],
  ['aomori-hanaikada', () => cherry(true)],
  ['aomori-oka-musha', () => armor(true)],
  ['aomori-senbein', cracker],
  ['aomori-nabe-shogun', pot],
  ['aomori-itakodori', () => owl(false)],
  ['aomori-kaza-mimizuku', () => owl(true)],
  ['aomori-tsugaru-nurin', () => lacquer(false)],
  ['aomori-nuri-kagayaki', () => lacquer(true)],
  ['aomori-kokeppi', () => moss(false)],
  ['aomori-oirase-kokejin', () => moss(true)],
  ['aomori-bunakko', () => beech(false)],
  ['aomori-buna-taiju', () => beech(true)],
  ['aomori-umi-nyan', () => gull(false)],
  ['aomori-umineko-taicho', () => gull(true)],
  ['aomori-magurodo', () => tuna(false)],
  ['aomori-kuro-magurodo', () => tuna(true)],
  ['aomori-himemassu', () => salmon(false)],
  ['aomori-himemasu-lord', () => salmon(true)],
  ['aomori-hachiro-ryu', () => dragon('lake')],
  ['aomori-boss-tsugaru-no-nushi', () => dragon('sea')],
  ['aomori-boss-tsugaru-no-nushi.p0', () => dragon('wind')],
  ['aomori-lastboss-tsugaru-tamenobu', () => armor(false)],
]);

// In-battle transformations have no separate encounter or monster definition.
export const aomoriOpponents = [...cast.keys()].filter((id) => !id.includes('.p'));

export function aomoriModel(id: string): Model | undefined {
  const build = cast.get(id);
  if (!build) return;
  const mesh = build();
  if (build === ringoron) return mesh;
  // Use the same ground plane and HP anchor as Ringoron, preserving each aspect ratio.
  const v = mesh.vertices;
  let low = Infinity,
    high = -Infinity;
  for (let i = 1; i < v.length; i += 9) {
    low = Math.min(low, v[i]!);
    high = Math.max(high, v[i]!);
  }
  const scale = 1.9 / (high - low);
  for (let i = 0; i < v.length; i += 9) {
    v[i] = v[i]! * scale;
    v[i + 1] = (v[i + 1]! - low) * scale;
    v[i + 2] = v[i + 2]! * scale;
  }
  return mesh;
}
