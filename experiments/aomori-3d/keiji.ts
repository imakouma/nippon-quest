import type { Model } from './model';
import { coast } from './coast';
import { waterside } from './waterside';
import { figure } from './ouNorthCraft';
import { garden } from './ouNorthScenery';
import { nature, park } from './ouSouthLand';
import { civic } from './ouSouthSites';
import { arena, museum } from './kantoEastCity';
import { rail } from './kantoEastCraft';
import { bamboo, ridge, valleyBridge } from './kantoNorthNature';
import { nikko, statue, torii } from './kantoNorthSacred';
import { warehouse } from './tokyoBayPort';
import { shore } from './tokyoBaySites';
import { gardenBridge, village } from './hokurikuCraft';
import { terraces } from './hokurikuLand';
import { teaGarden } from './hokurikuKanazawa';
import { lake, rows } from './fujiLand';
import { lakeStation, timberSpan } from './fujiRiver';
import { gate, sanctuary } from './fujiTemples';
import { kaichi, street } from './fujiTown';
import { castleWall, cypress, gassho, keep, templeHall } from './tokaiHeritage';
import { aqueduct, biwaMuseum, candleTower, hikone, seatBridge, station, tenbin } from './keijiCity';
import { avenue, boats, canal, sandbar } from './keijiLake';
import { kiyomizu, lakeHall, pavilion, phoenix, tahoto, toriiRow } from './keijiTemples';

// Atlas numbers are local to each district. Several markers are out of order on the source maps.
type Factory = () => Model | undefined;
const sites = new Map<string, Factory>();
function district(prefix: string, makers: readonly Factory[]) {
  makers.forEach((make, i) => sites.set(prefix + '-' + String(i + 1).padStart(2, '0'), make));
}
const stream = () => waterside('aomori-oirase-stream'),
  three = () => nikko('three'),
  shrine = () => sanctuary('suwa');
district('kyoto-kyoto-city', [
  kiyomizu,
  () => pavilion(true),
  () => pavilion(false),
  () => toriiRow(false),
  () => nikko('five'),
  () => cypress('palace'),
  station,
  candleTower,
  () => timberSpan('horai'),
  bamboo,
  () => gate('sanmon'),
  aqueduct,
]);
district('kyoto-sea', [
  sandbar,
  () => seatBridge(true),
  () => tahoto(true),
  boats,
  () => nature('islands'),
  () => coast('aomori-tappi-light'),
  () => shore('sand'),
  () => nature('pillar'),
  warehouse,
  () => civic('museum'),
  () => village('merchant'),
  () => keep('okazaki'),
]);
district('kyoto-forest', [
  () => village('straw'),
  () => gassho('hut'),
  () => village('shukunegi'),
  stream,
  () => lake(1),
  () => nature('dam'),
  () => civic('glass'),
  () => valleyBridge(0x374a51),
  () => garden('islands'),
  () => keep('turret'),
  arena,
  () => rail('trolley'),
]);
district('kyoto-tea', [
  phoenix,
  shrine,
  () => gardenBridge('timber'),
  () => figure('statue'),
  () => gate('nio'),
  () => templeHall('jimokuji'),
  () => rows('tea'),
  () => rows('hill'),
  three,
  three,
  () => timberSpan('horai'),
  () => teaGarden('lantern'),
]);
district('kyoto-otokuni', [
  bamboo,
  shrine,
  () => museum('art'),
  () => sanctuary('sengen'),
  () => torii('wood'),
  () => lake(4),
  () => templeHall('mieido'),
  () => gate('east'),
  () => sanctuary('kuonji'),
  () => templeHall('betsuin'),
  three,
  () => civic('octagon'),
]);
district('shiga-otsu', [
  () => lakeHall(false),
  () => sanctuary('sengen'),
  () => templeHall('mieido'),
  () => gate('nio'),
  () => tahoto(false),
  () => toriiRow(true),
  () => gate('romon'),
  () => lakeHall(true),
  () => seatBridge(false),
  () => rail('trolley'),
]);
district('shiga-konan', [
  () => cypress('takayama'),
  biwaMuseum,
  () => garden('lotus'),
  () => museum('tidal'),
  () => gate('sanmon'),
  shrine,
  () => ridge('green'),
  () => civic('museum'),
  () => village('inn'),
  () => garden('hydrangeas'),
]);
district('shiga-koka', [
  three,
  () => templeHall('jimokuji'),
  () => sanctuary('kuonji'),
  () => civic('glass'),
  () => museum('art'),
  () => statue('tanuki'),
  () => village('shukunegi'),
  () => village('straw'),
  () => keep('turret'),
  () => civic('clock'),
]);
district('shiga-higashiomi', [
  canal,
  () => street('narai'),
  () => civic('octagon'),
  () => castleWall(5),
  () => keep('gifu'),
  () => templeHall('betsuin'),
  () => sanctuary('stage'),
  () => torii('red'),
  () => village('merchant'),
  () => village('inn'),
]);
district('shiga-koto', [
  hikone,
  tenbin,
  () => teaGarden('pavilion'),
  () => street('fukushima'),
  () => sanctuary('takeda'),
  () => coast('aomori-osore-taikobashi'),
  kaichi,
  three,
  () => templeHall('nyoraido'),
  shrine,
]);
district('shiga-kohoku', [
  () => keep('ogaki'),
  () => village('salmon'),
  lakeStation,
  () => gate('sanmon'),
  () => sanctuary('stage'),
  () => nikko('gate'),
  () => sanctuary('kunozan'),
  () => ridge('snow'),
  () => castleWall(3),
  stream,
]);
district('shiga-kosei', [
  () => torii('river'),
  shrine,
  () => avenue(false),
  () => park('sakura'),
  () => terraces(false),
  canal,
  () => castleWall(4),
  () => shore('beach'),
  () => avenue(true),
  () => village('market'),
]);

export function keijiModel(id: string): Model | undefined {
  return sites.get(id)?.();
}
