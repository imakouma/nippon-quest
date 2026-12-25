import { Model } from './model';
import { harbour } from './harbour';
import { coast } from './coast';
import { heritage } from './heritage';
import { waterside } from './waterside';
import { peaks } from './peaks';
import { storehouse } from './hokkaidoCity';
import { bank } from './ouNorthCity';
import { bridge } from './ouNorthCraft';
import { garden } from './ouNorthScenery';
import { nature, park, symbol } from './ouSouthLand';
import { civic, hall, horseman } from './ouSouthSites';
import { arena, marineStadium, messe, museum, portTower, scienceHall } from './kantoEastCity';
import { bell, pagoda, rail, reservoir, stoneBuddha, torii } from './kantoEastCraft';
import { boardwalk, flowerBeds, kofun, mountain, umihotaru } from './kantoEastLand';

const traditional = (name: string) => () => {
  const m = heritage('aomori-' + name);
  return m instanceof Model ? m : undefined;
};

// The source atlas assigns two-digit numbers within each area. Use the original
// numbers explicitly so moving a marker in Tiled cannot change its architecture.
type Factory = () => Model | undefined;
const models = new Map<string, Factory>();
function district(prefix: string, sites: Record<number, Factory>) {
  for (const [key, make] of Object.entries(sites)) models.set(prefix + '-' + key.padStart(2, '0'), make);
}
district('chiba-bay', {
  1: messe,
  2: marineStadium,
  3: portTower,
  4: scienceHall,
  5: () => hall('castle'),
  6: () => garden('lotus'),
  7: () => rail('monorail'),
  8: () => symbol('windmill'),
  9: () => flowerBeds('rose'),
  10: () => museum('tidal'),
});
district('chiba-tokatsu', {
  1: traditional('kushihiki'),
  2: () => hall('pagoda'),
  3: traditional('fujita-villa'),
  4: () => park('hill'),
  5: () => storehouse('kanemori'),
  6: traditional('seibien'),
  7: traditional('benten-shrine'),
  8: () => flowerBeds('tulips'),
  9: () => symbol('windmill'),
  10: () => waterside('aomori-towada-lake'),
});
district('chiba-hokuso', {
  1: traditional('osorezan-gate'),
  2: traditional('kushihiki'),
  3: pagoda,
  4: traditional('kuroishi-komise'),
  5: () => storehouse('otaru-canal'),
  6: () => coast('aomori-tsuru-bridge'),
  7: traditional('shayokan'),
  8: () => hall('zuihoden'),
  9: () => coast('aomori-shiriyazaki'),
  10: () => nature('cliffs'),
});
district('chiba-kujukuri', {
  1: () => waterside('aomori-osuka'),
  2: () => storehouse('kofuku'),
  3: () => torii('cypress'),
  4: () => hall('zuihoden'),
  5: () => waterside('aomori-senjojiki'),
  6: () => waterside('aomori-tanesashi'),
  7: () => symbol('tower'),
  8: () => waterside('aomori-osuka'),
  9: () => coast('aomori-oma-lighthouse'),
  10: () => coast('aomori-ashigezaki'),
});
district('chiba-kazusa', {
  1: umihotaru,
  2: () => bridge(4),
  3: () => coast('aomori-osore-taikobashi'),
  4: () => mountain(false),
  5: () => mountain(true),
  6: stoneBuddha,
  7: () => flowerBeds('canola'),
  8: () => storehouse('kofuku'),
  9: () => rail('trolley'),
  10: () => peaks('aomori-choshi-falls'),
});
district('chiba-minamiboso', {
  1: () => coast('aomori-tappi-light'),
  2: () => peaks('aomori-kabushima-rock'),
  3: traditional('hirosaki-keep'),
  4: () => boardwalk(false),
  5: traditional('kabushima'),
  6: () => museum('tidal'),
  7: () => civic('aquarium'),
  8: traditional('kushihiki'),
  9: () => coast('aomori-shiriyazaki'),
  10: () => peaks('aomori-hotokegaura'),
});
district('saitama-central', {
  1: () => museum('rail'),
  2: () => rail('steam'),
  3: traditional('iwaki-romon'),
  4: traditional('kushihiki'),
  5: () => museum('bonsai'),
  6: arena,
  7: traditional('ote-mon'),
  8: () => museum('dolls'),
  9: () => museum('art'),
  10: () => museum('media'),
  11: () => nature('lotus'),
  12: () => park('avenue'),
});
district('saitama-east', {
  1: reservoir,
  2: () => park('field'),
  3: () => park('sakura'),
  4: traditional('kabushima'),
  5: () => torii('cypress'),
  6: () => waterside('aomori-ashinoko'),
  7: () => museum('mall'),
  8: () => coast('aomori-tsuru-bridge'),
  9: () => park('pine'),
  10: traditional('benten-shrine'),
  11: () => symbol('windmill'),
  12: () => waterside('aomori-aoike'),
  13: traditional('hirosaki-keep'),
  14: () => kofun(false),
  15: () => kofun(true),
  16: () => civic('museum'),
});
district('saitama-west', {
  1: bell,
  2: traditional('kuroishi-komise'),
  3: () => hall('inn'),
  4: traditional('kushihiki'),
  5: () => torii('vermilion'),
  6: traditional('fujita-villa'),
  7: () => flowerBeds('lily'),
  8: traditional('benten-shrine'),
  9: traditional('shayokan'),
  10: () => waterside('aomori-towada-lake'),
  11: () => museum('rock'),
  12: () => civic('glass'),
});
district('saitama-north', {
  1: () => hall('zuihoden'),
  2: traditional('osorezan-gate'),
  3: () => park('sakura'),
  4: traditional('seibien'),
  5: () => bank('iwate-kokaido'),
  6: () => storehouse('kanemori'),
  7: () => bank('akita-kodama-brewery'),
  8: () => civic('museum'),
  9: () => bank('iwate-bank'),
  10: horseman,
});
district('saitama-chichibu', {
  1: traditional('kushihiki'),
  2: traditional('iwaki-romon'),
  3: () => hall('zuihoden'),
  4: () => torii('triple'),
  5: traditional('kabushima'),
  6: () => waterside('aomori-oirase-stream'),
  7: () => boardwalk(true),
  8: () => flowerBeds('phlox'),
  9: () => harbour('aomori-bay-bridge'),
  10: () => nature('dam'),
  11: stoneBuddha,
  12: () => museum('dolls'),
});
export function kantoEastModel(id: string): Model | undefined {
  return models.get(id)?.();
}
