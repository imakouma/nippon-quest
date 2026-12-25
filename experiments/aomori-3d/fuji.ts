import { Model } from './model';
import { coast } from './coast';
import { heritage } from './heritage';
import { peaks } from './peaks';
import { waterside } from './waterside';
import { bank, blossom } from './ouNorthCity';
import { bridge, tower } from './ouNorthCraft';
import { garden, rocks, train } from './ouNorthScenery';
import { nature, park } from './ouSouthLand';
import { civic, hall } from './ouSouthSites';
import { museum } from './kantoEastCity';
import { stoneBuddha, torii } from './kantoEastCraft';
import { flowerBeds } from './kantoEastLand';
import { church, locomotive } from './kantoNorthCity';
import { bamboo, falls, flowerbed, ridge, valleyBridge } from './kantoNorthNature';
import { nikko } from './kantoNorthSacred';
import { suspension, terminal } from './tokyoBayPort';
import { shore } from './tokyoBaySites';
import { glazing } from './tokyoBaySkyline';
import { riverBoat, timberSpan, lakeStation } from './fujiRiver';
import { fuji, lake, lane, rows, omuro } from './fujiLand';
import { gate, keep, sanctuary } from './fujiTemples';
import { actTower, floodgate, furnace, kaichi, maglev, shingen, street, terrace } from './fujiTown';

type Maker = () => Model | undefined;
const models = new Map<string, Maker>();
// Numbers in the original landmark atlas, independent of where each object is placed.
function district(prefix: string, makers: readonly Maker[]) {
  makers.forEach((make, i) => models.set(prefix + '-' + String(i + 1).padStart(2, '0'), make));
}
const old = (kind: string) => () => {
  const group = heritage('aomori-' + kind);
  return group && new Model().add(group);
};
const alpine = () => peaks('aomori-hakkoda');
const lift = () => train('lift');
const shrine = old('kushihiki');
const stream = () => waterside('aomori-oirase-stream');

const five = () => nikko('five');
const pool = () => waterside('aomori-aoike');

district('nagano-hokushin', [
  () => sanctuary('zenkoji'),
  () => gate('sanmon'),
  () => gate('nio'),
  () => lane(false),
  () => gate('zuishin'),
  () => lake(1),
  () => lane(true),
  () => gate('taiko'),
  () => lake(2),
  () => rocks('steam'),
]);
district('nagano-alps', [
  () => keep('matsumoto'),
  kaichi,
  () => museum('art'),
  () => valleyBridge(0x805239),
  () => lake(3),
  alpine,
  () => ridge('snow'),
  () => rows('wasabi'),
  () => tower('wheel'),
  () => lake(4),
]);
district('nagano-ina', [
  () => ridge('snow'),
  alpine,
  lift,
  () => park('sakura'),
  () => coast('aomori-osore-taikobashi'),
  () => flowerbed('peach'),
  stream,
  () => valleyBridge(0xad3627),
  riverBoat,
  () => sanctuary('stage'),
]);
district('nagano-kiso', [
  () => street('narai'),
  () => timberSpan('narai'),
  () => street('tsumago'),
  old('shayokan'),
  old('seibien'),
  () => street('fukushima'),
  old('ote-mon'),
  () => waterside('aomori-senjojiki'),
  () => waterside('aomori-oirase-ashura'),
  () => peaks('aomori-iwaki'),
]);
district('nagano-suwa', [
  () => lake(5),
  () => keep('takashima'),
  () => torii('cypress'),
  () => sanctuary('suwa'),
  shrine,
  old('kabushima'),
  stoneBuddha,
  () => ridge('green'),
  () => nature('marsh'),
  () => lake(6),
]);
district('nagano-toshin', [
  () => lake(7),
  () => street('karuizawa'),
  () => falls(1, true),
  () => church(true),
  () => nature('azuma'),
  () => park('sakura'),
  () => gate('iron'),
  () => keep('ueda'),
  () => hall('kaisan'),
  () => nikko('three'),
]);
district('yamanashi-fuji-five', [
  () => fuji(false),
  () => lake(8),
  () => lake(9),
  () => lake(10),
  () => lake(11),
  pool,
  () => sanctuary('sengen'),
  () => torii('vermilion'),
  five,
  () => nature('cave'),
]);
district('yamanashi-fujikawa', [
  () => sanctuary('kuonji'),
  () => gate('sanmon'),
  five,
  () => blossom(false),
  stream,
  () => ridge('snow'),
  () => ridge('green'),
  () => lake(12),
  () => lake(13),
  () => hall('inn'),
]);
district('yamanashi-isawa', [
  () => rows('grape'),
  () => rows('hill'),
  () => bank('akita-akita-red-brick'),
  () => hall('kaisan'),
  () => gate('romon'),
  old('kabushima'),
  () => flowerbed('peach'),
  () => falls(5, true),
  () => lake(14),
  () => civic('museum'),
]);
district('yamanashi-kiyosato', [
  () => garden('pasture'),
  () => tower('barn'),
  () => valleyBridge(0xc83c29),
  () => falls(2, true),
  alpine,
  () => nature('wetland'),
  () => blossom(true),
  () => garden('forest'),
  () => train('local'),
  () => ridge('crags'),
]);
district('yamanashi-kofu', [
  () => torii('vermilion'),
  () => sanctuary('takeda'),
  () => keep('kofu'),
  () => gate('iron'),
  shingen,
  () => nature('pillar'),
  () => falls(1, false),
  () => waterside('aomori-oirase-ashura'),
  () => ridge('crags'),
  () => museum('art'),
]);
district('yamanashi-otsuki', [
  () => timberSpan('saru'),
  stream,
  () => ridge('crags'),
  () => rocks('cliffs'),
  () => nature('cliffs'),
  () => falls(2, false),
  () => falls(1, true),
  () => museum('rail'),
  maglev,
  () => ridge('twin'),
]);
district('shizuoka-central', [
  () => keep('sumpu'),
  () => gate('east'),
  () => sanctuary('kunozan'),
  () => gate('romon'),
  () => terrace(false),
  () => park('pine'),
  () => shore('beach'),
  () => tower('thatch'),
  () => street('utsunoya'),
  () => locomotive(false),
  () => valleyBridge(0x39757a),
  () => lake(15),
  lakeStation,
  () => rows('tea'),
  () => timberSpan('horai'),
]);
district('shizuoka-fuji', [
  () => fuji(true),
  () => falls(1, true),
  () => falls(1, false),
  () => lake(16),
  () => garden('pasture'),
  () => sanctuary('sengen'),
  pool,
  () => terrace(true),
  () => shore('spring'),
  () => suspension('path'),
  () => gate('nio'),
  () => terminal('market'),
  floodgate,
  () => lake(17),
  () => bridge(3),
]);
district('shizuoka-izu', [
  () => falls(3, true),
  () => rocks('lava'),
  () => valleyBridge(0x985438),
  () => coast('aomori-tappi-light'),
  omuro,
  () => hall('kaisan'),
  bamboo,
  () => falls(1, false),
  () => rocks('arch'),
  () => nature('islands'),
  () => train('blue'),
  () => rocks('sea'),
  () => coast('aomori-shiriyazaki'),
  () => street('perry'),
  furnace,
]);
district('shizuoka-west', [
  () => keep('hamamatsu'),
  () => lake(18),
  () => museum('media'),
  actTower,
  lift,
  () => flowerBeds('tulips'),
  old('kabushima'),
  () => park('garden'),
  () => shore('sand'),
  () => keep('kakegawa'),
  old('shayokan'),
  () => glazing('garden'),
  () => sanctuary('kuonji'),
  () => coast('aomori-oma-lighthouse'),
  old('kuroishi-komise'),
]);
export function fujiModel(id: string): Model | undefined {
  return models.get(id)?.();
}
