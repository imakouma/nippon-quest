import { Model } from './model';
import { heritage } from './heritage';
import { peaks } from './peaks';
import { coast } from './coast';
import { harbour } from './harbour';
import { waterside } from './waterside';
import { bank, fort, gallery } from './ouNorthCity';
import { tower, bridge } from './ouNorthCraft';
import { garden, rocks, train } from './ouNorthScenery';
import { hall, civic } from './ouSouthSites';
import { nature, park, symbol } from './ouSouthLand';
import { nikko, pavilion, statue, torii } from './kantoNorthSacred';
import { civicTower, church, mill, rocket, locomotive, float, skyscraper } from './kantoNorthCity';
import { flowerbed, valleyBridge, bamboo, spa, falls, sail, ridge } from './kantoNorthNature';
import { undergroundStation, fishWeir } from './kantoNorthRiver';

type Maker = () => Model | undefined;
const sites = new Map<string, Maker>();
// The original atlas numbers each district's markers 01–12, independently of draw order.
function district(area: string, makers: readonly Maker[]) {
  makers.forEach((make, i) => sites.set(area + '-' + String(i + 1).padStart(2, '0'), make));
}
const old = (kind: string) => () => {
  const group = heritage('aomori-' + kind);
  return group && new Model().add(group);
};
const water = (kind: string) => () => waterside('aomori-' + kind);
const shrine = old('kushihiki'),
  temple = old('kabushima'),
  gate = old('iwaki-romon');
const red = old('benten-shrine'),
  castleGate = old('ote-mon');
const hallMuseum = () => civic('museum'),
  lift = () => train('lift'),
  dam = () => nature('dam');
const stoneWall = () => fort(false, true),
  keep = () => fort(true);
const lake = water('towada-lake'),
  stream = water('oirase-stream'),
  pool = water('aoike');
const arc = () => coast('aomori-osore-taikobashi');

district('ibaraki-north', [
  () => falls(4, false),
  () => valleyBridge(0x307da0),
  dam,
  () => pavilion('hexagon'),
  water('senjojiki'),
  () => peaks('aomori-kabushima-rock'),
  () => civic('station'),
  () => civicTower('sphere'),
  () => ridge('green'),
  shrine,
  old('fujita-villa'),
  () => civic('school'),
]);
district('ibaraki-central', [
  () => pavilion('koubun'),
  () => flowerbed('plum'),
  old('shayokan'),
  castleGate,
  () => civicTower('art'),
  water('ashinoko'),
  () => torii('reef'),
  () => civic('aquarium'),
  () => civicTower('marine'),
  () => flowerbed('blue'),
  red,
  gallery,
]);
district('ibaraki-rokko', [
  shrine,
  gate,
  pool,
  () => park('sport'),
  temple,
  () => torii('river'),
  () => flowerbed('iris'),
  arc,
  () => symbol('windmill'),
  water('osuka'),
  () => nikko('spire'),
  old('osorezan-gate'),
]);
district('ibaraki-south', [
  () => ridge('twin'),
  shrine,
  () => train('local'),
  () => rocket(true),
  () => rocket(false),
  () => statue('ushiku'),
  () => bank('akita-kodama-brewery'),
  keep,
  castleGate,
  () => harbour('aomori-towada-cruise'),
  sail,
  () => civic('glass'),
]);
district('ibaraki-west', [
  old('kuroishi-komise'),
  () => civic('octagon'),
  red,
  gate,
  old('shayokan'),
  temple,
  () => hall('castle'),
  shrine,
  hallMuseum,
  () => flowerbed('peach'),
  () => tower('thatch'),
  gallery,
]);

district('tochigi-nikko', [
  () => nikko('gate'),
  () => nikko('five'),
  () => pavilion('stable'),
  red,
  () => torii('red'),
  arc,
  () => falls(1, false),
  lake,
  () => peaks('aomori-iwaki'),
  () => nature('wetland'),
  () => falls(2, true),
  () => valleyBridge(0x94724c),
]);
district('tochigi-nasu', [
  () => nature('azuma'),
  lift,
  shrine,
  () => rocks('steam'),
  () => church(true),
  () => garden('pasture'),
  () => tower('barn'),
  () => valleyBridge(0xc3532e),
  stream,
  () => falls(3, false),
  () => valleyBridge(0x996340),
  stoneWall,
]);
district('tochigi-central', [
  () => rocks('mine'),
  () => statue('peace'),
  () => hall('kaisan'),
  () => torii('wood'),
  () => civicTower('radio'),
  keep,
  () => church(false),
  gallery,
  bamboo,
  () => torii('stone'),
  shrine,
  float,
]);
district('tochigi-south', [
  () => garden('wisteria'),
  old('osorezan-gate'),
  old('shayokan'),
  temple,
  gate,
  old('kuroishi-komise'),
  water('nenokuchi'),
  () => harbour('aomori-towada-cruise'),
  () => bank('akita-kosaka-office'),
  red,
  pool,
  lake,
]);
district('tochigi-east', [
  () => tower('thatch'),
  hallMuseum,
  () => nikko('three'),
  shrine,
  () => locomotive(true),
  () => locomotive(false),
  red,
  () => statue('ebisu'),
  () => civic('glass'),
  fishWeir,
  () => peaks('aomori-choshi-falls'),
  () => civic('octagon'),
]);

district('gunma-central', [
  skyscraper,
  () => bank('iwate-kokaido'),
  () => pavilion('rinkou'),
  () => civic('glass'),
  water('ashinoko'),
  () => flowerbed('rose'),
  arc,
  red,
  () => garden('islands'),
  () => ridge('green'),
  () => spa('stairs'),
  shrine,
]);
district('gunma-west', [
  () => mill(true),
  () => mill(false),
  () => bridge(4),
  () => train('blue'),
  lake,
  () => ridge('crags'),
  gate,
  () => statue('white'),
  () => hall('zuihoden'),
  keep,
  old('shayokan'),
  hallMuseum,
]);
district('gunma-agatsuma', [
  () => spa('yubatake'),
  old('osore-hot-shed'),
  temple,
  () => rocks('steam'),
  () => nature('crater'),
  () => rocks('lava'),
  red,
  dam,
  lake,
  stream,
  () => hall('inn'),
  pool,
]);
district('gunma-tone-numata', [
  () => ridge('snow'),
  lift,
  undergroundStation,
  () => valleyBridge(0xd9482c),
  water('oirase-ashura'),
  dam,
  () => falls(1, true),
  red,
  stoneWall,
  old('seibien'),
  () => nature('marsh'),
  water('ashinoko'),
]);
district('gunma-east', [
  old('kuroishi-komise'),
  old('shayokan'),
  () => bank('akita-kosaka-office'),
  () => pavilion('silk'),
  () => train('express'),
  () => fort(false),
  shrine,
  () => hall('zuihoden'),
  temple,
  () => statue('tanuki'),
  () => nature('lotus'),
  () => flowerbed('azalea'),
]);

export function kantoNorthModel(id: string): Model | undefined {
  return sites.get(id)?.();
}
