import { Model } from './model';
import { heritage } from './heritage';
import { coast } from './coast';
import { peaks } from './peaks';
import { harbour } from './harbour';
import { waterside } from './waterside';
import { storehouse } from './hokkaidoCity';
import { bank, fort, gallery } from './ouNorthCity';
import { bridge, figure, tower } from './ouNorthCraft';
import { garden, train } from './ouNorthScenery';
import { nature, park, symbol } from './ouSouthLand';
import { civic, hall } from './ouSouthSites';
import { flowerBeds } from './kantoEastLand';
import { museum, portTower } from './kantoEastCity';
import { rail, torii } from './kantoEastCraft';
import { bamboo, flowerbed, falls, ridge, valleyBridge } from './kantoNorthNature';
import { nikko, pavilion, torii as gate } from './kantoNorthSacred';
import { church, mill } from './kantoNorthCity';
import { glazing } from './tokyoBaySkyline';
import { terminal, wheel, transport } from './tokyoBayPort';
import { shore } from './tokyoBaySites';
import { castleWall, keep, cypress, gassho, templeHall } from './tokaiHeritage';
import { imperial, mirai, museumWing, oasis, planetarium, zooEntrance } from './tokaiCity';
import { coaster, maneki, marriageRocks, potteryRoad, uji, ukai, terraces } from './tokaiCraft';

type Factory = () => Model | undefined;
const models = new Map<string, Factory>();
// Numbers within a district are stable atlas IDs, independent of the drawing order in Tiled.
function district(prefix: string, factories: readonly Factory[]) {
  factories.forEach((factory, i) => models.set(prefix + '-' + String(i + 1).padStart(2, '0'), factory));
}
const old = (kind: string) => () => {
  const group = heritage('aomori-' + kind);
  return group && new Model().add(group);
};
const shrine = old('kushihiki'),
  temple = old('kabushima'),
  red = old('benten-shrine');
const templeGate = old('osorezan-gate'),
  shrineGate = old('iwaki-romon');
const arcade = old('kuroishi-komise'),
  merchant = old('shayokan');
const stream = () => waterside('aomori-oirase-stream'),
  lake = () => waterside('aomori-towada-lake');
const dam = () => nature('dam'),
  boat = () => harbour('aomori-towada-cruise');
const arch = () => coast('aomori-osore-taikobashi'),
  lift = () => train('lift');
const turret = () => keep('turret'),
  gatehouse = old('ote-mon');

district('aichi-nagoya', [
  () => keep('nagoya'),
  () => cypress('palace'),
  turret,
  () => cypress('atsuta'),
  templeGate,
  mirai,
  oasis,
  planetarium,
  zooEntrance,
  () => museum('rail'),
]);
district('aichi-owari-north', [
  () => keep('inuyama'),
  arcade,
  imperial,
  () => church(true),
  () => rail('steam'),
  old('fujita-villa'),
  () => hall('castle'),
  () => civic('museum'),
  () => potteryRoad('seto'),
  wheel,
]);
district('aichi-owari-west', [
  shrineGate,
  shrine,
  temple,
  () => garden('wisteria'),
  templeGate,
  () => templeHall('jimokuji'),
  () => nikko('three'),
  () => garden('lotus'),
  () => nikko('gate'),
  () => tower('selion'),
]);
district('aichi-chita', [
  () => potteryRoad('bank'),
  maneki,
  () => potteryRoad('kiln'),
  () => terminal('airport'),
  () => storehouse('otaru-canal'),
  () => museumWing('mist'),
  () => mill(true),
  () => shore('sand'),
  () => coast('aomori-shiriyazaki'),
  boat,
]);
district('aichi-nishi-mikawa', [
  () => keep('okazaki'),
  () => storehouse('kunimare'),
  templeGate,
  () => figure('statue'),
  arch,
  stream,
  arcade,
  () => park('sakura'),
  () => glazing('art'),
  turret,
]);
district('aichi-higashi-mikawa', [
  templeGate,
  temple,
  turret,
  () => transport('enoden'),
  () => glazing('garden'),
  () => bridge(5),
  shrine,
  wheel,
  () => shore('beach'),
  () => coast('aomori-oma-lighthouse'),
]);
district('aichi-oku-mikawa', [
  () => ridge('crags'),
  temple,
  templeGate,
  () => hall('zuihoden'),
  () => falls(7, false),
  () => waterside('aomori-oirase-ashura'),
  () => nature('cave'),
  () => ridge('green'),
  () => flowerBeds('phlox'),
  () => peaks('aomori-kumoi-falls'),
]);

district('gifu-gifu-city', [
  () => keep('gifu'),
  () => ridge('green'),
  ukai,
  stream,
  () => templeHall('shohoji'),
  shrine,
  arcade,
  () => flowerbed('plum'),
  () => museumWing('plane'),
  () => symbol('memorial'),
  () => templeHall('betsuin'),
  () => hall('zuihoden'),
]);
district('gifu-hida', [
  () => gassho('wada'),
  () => gassho('kanda'),
  () => gassho('nagase'),
  arcade,
  () => cypress('takayama'),
  arch,
  () => storehouse('otaru-canal'),
  () => ridge('snow'),
  lift,
  () => falls(5, true),
  () => peaks('aomori-choshi-falls'),
  () => gassho('odo'),
]);
district('gifu-chuno', [
  () => keep('gujo'),
  stream,
  () => valleyBridge(0x59837a),
  () => waterside('aomori-nenokuchi'),
  arcade,
  () => museum('art'),
  temple,
  () => storehouse('kofuku'),
  () => garden('lotus'),
  () => gate('stone'),
  () => park('hill'),
  () => train('local'),
]);
district('gifu-seino', [
  () => falls(2, false),
  () => ridge('green'),
  () => garden('circles'),
  () => keep('ogaki'),
  () => hall('castle'),
  stream,
  () => symbol('flag'),
  () => civic('museum'),
  () => waterside('aomori-oirase-ashura'),
  lake,
  dam,
  () => hall('godai'),
]);
district('gifu-tono', [
  arcade,
  () => tower('wheel'),
  () => nature('cliffs'),
  boat,
  gatehouse,
  () => castleWall(6),
  merchant,
  () => museumWing('pottery'),
  () => hall('kaisan'),
  () => coast('aomori-tsuru-bridge'),
  () => museum('art'),
  () => falls(3, true),
]);

district('mie-hokusei', [
  () => torii('cypress'),
  shrine,
  () => fort(false, true),
  () => gate('river'),
  old('seibien'),
  () => flowerBeds('tulips'),
  coaster,
  portTower,
  () => storehouse('kanemori'),
  () => ridge('crags'),
  lift,
  arcade,
]);
district('mie-chunansei', [
  () => castleWall(3),
  merchant,
  old('seibien'),
  arcade,
  old('fujita-villa'),
  () => garden('hydrangeas'),
  () => castleWall(4),
  () => templeHall('nyoraido'),
  () => templeHall('mieido'),
  () => museumWing('mie'),
  () => museumWing('tsu'),
  dam,
]);
district('mie-iga', [
  () => keep('iga'),
  () => castleWall(5),
  () => pavilion('hexagon'),
  merchant,
  arcade,
  () => gassho('hut'),
  () => civic('school'),
  () => bank('iwate-kokaido'),
  () => falls(1, false),
  () => falls(2, true),
  () => nature('cliffs'),
  lake,
]);
district('mie-iseshima', [
  uji,
  () => gate('wood'),
  () => cypress('ise'),
  arcade,
  merchant,
  marriageRocks,
  red,
  () => civic('aquarium'),
  () => museumWing('pearl'),
  () => coast('aomori-tappi-light'),
  () => coast('aomori-oma-lighthouse'),
  () => nature('islands'),
]);
district('mie-higashikishu', [
  () => coast('aomori-route339-stairs'),
  bamboo,
  () => waterside('aomori-senjojiki'),
  () => peaks('aomori-kabushima-rock'),
  () => shore('sand'),
  () => gate('stone'),
  () => peaks('aomori-hotokegaura'),
  terraces,
  () => nature('cliffs'),
  () => terminal('pier'),
  gallery,
  shrine,
]);

export function tokaiModel(id: string): Model | undefined {
  return models.get(id)?.();
}
