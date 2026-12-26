import type { Model } from './model';
import { coast } from './coast';
import { bank } from './ouNorthCity';
import { rocks } from './ouNorthScenery';
import { civic, hall } from './ouSouthSites';
import { nature, park } from './ouSouthLand';
import { tower } from './hokkaidoCity';
import { riverBoat } from './fujiRiver';
import { ridge, falls, flowerbed, valleyBridge } from './kantoNorthNature';
import { mill, locomotive } from './kantoNorthCity';
import { fishWeir } from './kantoNorthRiver';
import { torii, statue } from './kantoNorthSacred';
import { rail, stoneBuddha } from './kantoEastCraft';
import { flowerBeds, kofun } from './kantoEastLand';
import { museum } from './kantoEastCity';
import { gate as chineseGate, sailingShip, suspension, terminal, transport } from './tokyoBayPort';
import { shore, reservoir } from './tokyoBaySites';
import { glazing } from './tokyoBaySkyline';
import { cliffs, terraces, goldMine } from './hokurikuLand';
import { castleAnnex, gardenBridge, spaFootbath, village } from './hokurikuCraft';
import { dinosaur, glassGallery } from './hokurikuCity';
import { teaGarden } from './hokurikuKanazawa';
import { marriageRocks, potteryRoad } from './tokaiCraft';
import { castleWall, templeHall, gassho, cypress, keep as donjon } from './tokaiHeritage';
import { museumWing, zooEntrance } from './tokaiCity';
import { keep, gate, sanctuary } from './fujiTemples';
import { lake, rows, omuro } from './fujiLand';
import { street, kaichi, floodgate } from './fujiTown';
import { canal } from './keijiLake';
import { toriiRow } from './keijiTemples';
import { aquarium, rugby } from './hanshinCraft';
import { foreignHouse } from './hanshinPort';
import { castleGate, machiya, observatory, lanterns } from './kiiSites';
import { pagoda, romon } from './kiiTemples';
import { strait, coastRocks } from './kiiNature';
import { dazaifu, kumamotoKeep, steps, takegawara, yoshinogari } from './kyushuNorthHeritage';
import { church, dejima, fukuokaTower, hashima, opam } from './kyushuNorthPorts';
import { aso, citrusStop, jigoku, liftBridge, stoneBridge } from './kyushuNorthWater';
import { balloon, coal, moji, porcelain, wheelhouse } from './kyushuNorthCraft';

type Factory = () => Model | undefined;
const factories = new Map<string, Factory>();
// Use the numeric suffix in the source atlas. Island markers share the same
// district namespace as the main field and aren't in map-layer order.
function district(prefix: string, models: readonly Factory[]) {
  models.forEach((build, index) => factories.set(prefix + '-' + String(index + 1).padStart(2, '0'), build));
}
const shrine = () => sanctuary('suwa');
const redShrine = () => sanctuary('sengen');
const estate = () => village('kaga');
const archive = () => civic('museum');
const western = () => foreignHouse('settlement');
const manor = () => foreignHouse('mint');
const seaBridge = () => suspension('rainbow');
const stoneWall = () => castleWall(6);
const merchant = () => village('merchant');
const mine = () => coal(false);
const ropeway = () => transport('oyama');
const islandView = () => nature('islands');
const folktown = () => street('narai');
const seaGate = () => torii('river');
const cliffView = () => observatory(true);
const hotSpring = () => hall('inn');

district('fukuoka-fukuoka', [
  fukuokaTower,
  () => lake(1),
  () => castleAnnex('longhouse'),
  () => museumWing('mie'),
  machiya,
  redShrine,
  () => pagoda('muroji'),
  () => romon('nara'),
  dazaifu,
  () => glazing('forum'),
  () => gate('iron'),
  () => torii('reef'),
  marriageRocks,
  shrine,
  () => torii('stone'),
]);
district('fukuoka-kitakyushu', [
  () => donjon('okazaki'),
  moji,
  () => foreignHouse('weathercock'),
  () => bank('iwate-bank'),
  () => bank('akita-akita-red-brick'),
  () => gardenBridge('tenmon'),
  () => valleyBridge(0xc63427),
  () => transport('takao'),
  () => ridge('green'),
  () => park('hill'),
  () => rocks('stalactite'),
  () => dinosaur(true),
  () => bank('iwate-kokaido'),
  shrine,
  () => shore('sand'),
]);
district('fukuoka-chikugo', [
  riverBoat,
  western,
  () => teaGarden('pine'),
  machiya,
  merchant,
  () => rows('tea'),
  folktown,
  () => gassho('wada'),
  shrine,
  () => statue('white'),
  () => museum('art'),
  mine,
  () => bank('akita-kosaka-office'),
  liftBridge,
  archive,
]);
district('fukuoka-chikuho', [
  () => castleAnnex('stage'),
  estate,
  archive,
  () => rail('steam'),
  () => mill(true),
  () => coal(true),
  mine,
  () => mill(false),
  () => locomotive(false),
  () => templeHall('mieido'),
  () => torii('stone'),
  ropeway,
  () => glassGallery(false),
  () => locomotive(true),
  () => reservoir(3),
]);

district('saga-central', [
  castleGate,
  () => castleAnnex('longhouse'),
  machiya,
  () => bank('iwate-bank'),
  estate,
  balloon,
  shrine,
  liftBridge,
  () => museum('tidal'),
  () => templeHall('nyoraido'),
  () => falls(1, false),
  () => park('sakura'),
]);
district('saga-east', [
  () => yoshinogari('watch'),
  () => yoshinogari('pit'),
  () => yoshinogari('barn'),
  () => gassho('kanda'),
  () => park('cherry'),
  () => gate('zuishin'),
  shrine,
  () => museumWing('tsu'),
  rugby,
  () => templeHall('jimokuji'),
  () => flowerbed('azalea'),
  () => flowerBeds('canola'),
]);
district('saga-northwest', [
  () => donjon('nagoya'),
  () => bank('iwate-bank'),
  estate,
  () => torii('stone'),
  () => park('pine'),
  stoneWall,
  archive,
  seaBridge,
  () => village('market'),
  () => cliffs('arch'),
  () => terraces(true),
  () => shore('cove'),
]);
district('saga-south', [
  () => gate('romon'),
  () => romon('kii'),
  () => cypress('atsuta'),
  () => glazing('garden'),
  () => torii('wood'),
  () => foreignHouse('weathercock'),
  () => falls(2, true),
  () => sanctuary('stage'),
  () => romon('suzaku'),
  merchant,
  () => toriiRow(true),
  () => nature('marsh'),
]);
district('saga-west', [
  () => porcelain(false),
  () => porcelain(true),
  () => potteryRoad('bank'),
  () => potteryRoad('seto'),
  () => goldMine('adit'),
  () => museumWing('pottery'),
  manor,
  () => civic('clock'),
  () => potteryRoad('kiln'),
  () => gardenBridge('timber'),
  shrine,
  machiya,
]);

district('nagasaki-nagasaki', [
  () => church('oura'),
  manor,
  () => stoneBridge(2),
  () => chineseGate(true),
  () => gate('romon'),
  dejima,
  () => statue('peace'),
  () => church('urakami'),
  () => observatory(false),
  hashima,
]);
district('nagasaki-goto', [
  () => church('dozaki'),
  () => church('mizunoura'),
  () => church('aosagaura'),
  () => church('kashiragashima'),
  () => church('gorin'),
  () => coast('aomori-shiriyazaki'),
  () => shore('beach'),
  omuro,
  stoneWall,
  () => valleyBridge(0x738f9f),
]);
district('nagasaki-hirado-matsuura', [
  () => donjon('iga'),
  () => valleyBridge(0xc03023),
  () => church('hirado'),
  () => village('salmon'),
  estate,
  () => valleyBridge(0x3e9298),
  () => coastRocks('pillars'),
  () => terraces(false),
  () => terraces(true),
  archive,
]);
district('nagasaki-iki', [
  () => rocks('head'),
  () => torii('reef'),
  () => torii('stone'),
  shrine,
  () => cliffs('split'),
  () => shore('sand'),
  () => cliffs('arch'),
  () => museum('rock'),
  () => yoshinogari('pit'),
  () => steps(true),
]);
district('nagasaki-isahaya-omura', [
  () => stoneBridge(2),
  stoneWall,
  () => donjon('turret'),
  shrine,
  () => flowerbed('iris'),
  () => shore('beach'),
  () => terminal('airport'),
  () => lanterns(true),
  () => flowerBeds('canola'),
  () => citrusStop(true),
]);
district('nagasaki-saikai', [
  () => valleyBridge(0xc03d2a),
  () => valleyBridge(0x648b93),
  seaBridge,
  zooEntrance,
  () => rocks('stalactite'),
  () => falls(1, false),
  () => citrusStop(false),
  () => shore('cove'),
  cliffView,
  () => shore('sand'),
]);
district('nagasaki-sasebo', [
  islandView,
  () => sailingShip(false),
  aquarium,
  () => observatory(false),
  () => civic('clock'),
  () => bank('akita-akita-red-brick'),
  () => potteryRoad('seto'),
  () => potteryRoad('kiln'),
  kaichi,
  () => kofun(true),
]);
district('nagasaki-shimabara', [
  () => donjon('ogaki'),
  estate,
  canal,
  () => jigoku('unzen'),
  () => aso('unzen'),
  ropeway,
  spaFootbath,
  stoneWall,
  western,
  () => civic('school'),
]);
district('nagasaki-tsushima', [
  seaGate,
  shrine,
  () => castleWall(4),
  islandView,
  cliffView,
  () => templeHall('betsuin'),
  () => gate('sanmon'),
  () => steps(false),
  () => valleyBridge(0xc5361d),
  () => shore('beach'),
]);

district('kumamoto-city', [
  () => kumamotoKeep('main'),
  () => kumamotoKeep('uto'),
  () => kumamotoKeep('iida'),
  castleGate,
  merchant,
  () => teaGarden('swan'),
  () => teaGarden('pavilion'),
  estate,
  machiya,
  redShrine,
]);
district('kumamoto-aso', [
  () => aso('crater'),
  () => aso('grass'),
  () => aso('komezuka'),
  () => ridge('crags'),
  () => gate('sanmon'),
  shrine,
  () => falls(1, true),
  () => shore('spring'),
  () => steps(true),
  () => village('inn'),
]);
district('kumamoto-amakusa', [
  () => valleyBridge(0x94a6aa),
  () => valleyBridge(0xd8cc90),
  () => church('sakitsu'),
  () => village('port'),
  () => church('oe'),
  () => cliffs('arch'),
  () => sailingShip(true),
  western,
  manor,
  archive,
]);
district('kumamoto-central', [
  () => stoneBridge(1, true),
  () => stoneBridge(1),
  () => stoneBridge(2),
  () => falls(1, false),
  () => steps(false),
  () => dinosaur(true),
  () => lake(2),
  () => civic('station'),
  fishWeir,
  () => nature('dam'),
]);
district('kumamoto-north', [
  mine,
  () => mill(true),
  () => castleAnnex('stage'),
  takegawara,
  floodgate,
  () => pagoda('horyuji'),
  () => civic('octagon'),
  () => strait('canyon'),
  () => kofun(false),
  () => ridge('green'),
]);
district('kumamoto-south', [
  () => romon('koya'),
  shrine,
  stoneWall,
  riverBoat,
  folktown,
  () => locomotive(true),
  () => castleWall(4),
  hotSpring,
  () => suspension('path'),
  () => museumWing('tsu'),
]);

district('oita-central', [
  opam,
  () => donjon('turret'),
  aquarium,
  () => ridge('green'),
  stoneBuddha,
  () => street('fukushima'),
  () => keep('ueda'),
  () => shore('island'),
  () => lake(3),
  () => ridge('twin'),
]);
district('oita-east', [
  () => tower(true),
  takegawara,
  () => jigoku('sea'),
  () => jigoku('blood'),
  () => jigoku('kannawa'),
  () => donjon('gujo'),
  () => street('tsumago'),
  () => templeHall('jimokuji'),
  () => gate('nio'),
  () => coast('aomori-tappi-light'),
]);
district('oita-hohi', [
  stoneWall,
  () => rocks('grotto'),
  archive,
  () => nature('dam'),
  () => falls(1, true),
  () => suspension('path'),
  () => falls(2, true),
  canal,
  () => flowerbed('blue'),
  () => park('hill'),
]);
district('oita-north', [
  () => keep('hamamatsu'),
  machiya,
  () => stoneBridge(5),
  () => goldMine('tunnel'),
  () => ridge('crags'),
  redShrine,
  () => romon('suzaku'),
  () => gardenBridge('gallery'),
  () => templeHall('nyoraido'),
  merchant,
]);
district('oita-south', [
  stoneWall,
  castleGate,
  folktown,
  estate,
  () => museum('art'),
  marriageRocks,
  () => coast('aomori-shiriyazaki'),
  islandView,
  () => shore('cove'),
  () => shore('sand'),
]);
district('oita-west', [
  merchant,
  machiya,
  () => village('salmon'),
  wheelhouse,
  archive,
  () => falls(2, false),
  () => suspension('path'),
  () => falls(1, false),
  () => nature('wetland'),
  hotSpring,
]);

export function kyushuNorthModel(id: string): Model | undefined {
  return factories.get(id)?.();
}
