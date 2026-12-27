import type { Model } from './model';
import { coast } from './coast';
import { riverBoat } from './fujiRiver';
import { gate, sanctuary } from './fujiTemples';
import { kaichi, street } from './fujiTown';
import { aquarium, tahoto } from './hanshinCraft';
import { foreignHouse, maritime, strait } from './hanshinPort';
import { storehouse } from './hokkaidoCity';
import { cityTower, glassGallery } from './hokurikuCity';
import { castleAnnex, gardenBridge, village } from './hokurikuCraft';
import { teaGarden, dreamMuseum } from './hokurikuKanazawa';
import { cliffs, goldMine, terraces } from './hokurikuLand';
import { museum, scienceHall } from './kantoEastCity';
import { rail } from './kantoEastCraft';
import { flowerBeds } from './kantoEastLand';
import { civicTower } from './kantoNorthCity';
import { falls, flowerbed, ridge, valleyBridge } from './kantoNorthNature';
import { torii } from './kantoNorthSacred';
import { biwaMuseum } from './keijiCity';
import { avenue, canal } from './keijiLake';
import { lakeHall } from './keijiTemples';
import { cedars, coastRocks, strait as gorge } from './kiiNature';
import { castleGate, machiya, observatory, promenade } from './kiiSites';
import { greatHall, pagoda } from './kiiTemples';
import { figure } from './ouNorthCraft';
import { rocks, train } from './ouNorthScenery';
import { nature, park, symbol } from './ouSouthLand';
import { civic } from './ouSouthSites';
import { museumWing, zooEntrance } from './tokaiCity';
import { marriageRocks } from './tokaiCraft';
import { castleWall, cypress, gassho, keep, templeHall } from './tokaiHeritage';
import { suspension, terminal, transport } from './tokyoBayPort';
import { reservoir, shore } from './tokyoBaySites';
import { glazing } from './tokyoBaySkyline';
import { kazura, lowBridge, naruto, shimanami } from './shikokuWater';
import { clock, dogo, kotohira, matsuyama, ryoma, theatre } from './shikokuSites';
import { angelRoad, capePool, katsurahama, olive, ritsurin } from './shikokuLand';

type Factory = () => Model | undefined;
const factories = new Map<string, Factory>();
// Landmark IDs are numbered by district in the inspection catalogue, not in Tiled draw order.
function district(prefix: string, models: readonly Factory[]) {
  models.forEach((build, i) => factories.set(prefix + '-' + String(i + 1).padStart(2, '0'), build));
}
const lighthouse = () => coast('aomori-tappi-light');
const tallLight = () => coast('aomori-shiriyazaki');
const gondola = () => transport('oyama');
const nio = () => gate('nio');
const shrine = () => sanctuary('suwa');
const hall = () => templeHall('jimokuji');

district('tokushima-east', [
  naruto,
  () => strait(true),
  () => observatory(false),
  () => museum('art'),
  () => foreignHouse('weathercock'),
  hall,
  nio,
  () => templeHall('nyoraido'),
  shrine,
  () => torii('wood'),
  () => village('merchant'),
  () => museum('media'),
  gondola,
  () => symbol('dome'),
  () => castleWall(4),
  () => gate('iron'),
  () => teaGarden('iris'),
  promenade,
  () => village('salmon'),
  () => gate('sanmon'),
]);
district('tokushima-south', [
  () => tahoto(true),
  () => greatHall('kondo'),
  () => shore('beach'),
  () => civic('aquarium'),
  () => cliffs('tojinbo'),
  () => shore('sand'),
  () => shore('cove'),
  () => coastRocks('shelf'),
  lighthouse,
  tallLight,
  () => museumWing('pearl'),
  () => shore('beach'),
  () => shore('island'),
  riverBoat,
  () => falls(1, false),
  () => greatHall('kongo'),
  () => gate('sanmon'),
  () => transport('takao'),
  () => nature('dam'),
  () => falls(2, true),
]);
district('tokushima-west', [
  () => kazura('iya'),
  () => gorge('canyon'),
  () => figure('statue'),
  () => falls(1, false),
  () => cliffs('kiyotsu'),
  () => gorge('raft'),
  () => gorge('river'),
  () => kazura('male'),
  () => kazura('female'),
  () => village('straw'),
  () => ridge('green'),
  () => train('lift'),
  () => cypress('takayama'),
  () => street('narai'),
  machiya,
  () => theatre('odeon'),
  () => street('tsumago'),
  () => village('shukunegi'),
  () => coastRocks('pillars'),
  () => sanctuary('kunozan'),
]);

district('kagawa-chusan', [
  () => keep('iga'),
  () => castleWall(8),
  () => foreignHouse('settlement'),
  () => pagoda('horyuji'),
  () => templeHall('mieido'),
  () => gate('sanmon'),
  kotohira,
  () => theatre('kanamaru'),
  () => strait(false),
  () => museum('tidal'),
  aquarium,
  () => flowerBeds('canola'),
]);
district('kagawa-seisan', [
  () => shore('sand'),
  () => park('garden'),
  () => torii('stone'),
  hall,
  () => templeHall('betsuin'),
  () => shore('beach'),
  () => museumWing('tsu'),
  () => reservoir(4),
  () => terminal('pier'),
  () => village('port'),
  () => foreignHouse('mint'),
  () => park('sakura'),
]);
district('kagawa-shodoshima', [
  angelRoad,
  canal,
  () => street('utsunoya'),
  () => olive(true),
  () => olive(false),
  () => village('merchant'),
  () => civic('school'),
  () => storehouse('kunimare'),
  () => ridge('crags'),
  gondola,
  () => terraces(false),
  dreamMuseum,
]);
district('kagawa-takamatsu', [
  () => ritsurin(false),
  () => lakeHall(true),
  () => ritsurin(true),
  () => keep('turret'),
  () => cityTower('messe'),
  tallLight,
  hall,
  () => terminal('pier'),
  () => gassho('hut'),
  () => terminal('expo'),
  () => museum('rock'),
  lighthouse,
]);
district('kagawa-tosan', [
  () => village('merchant'),
  machiya,
  () => castleWall(5),
  shrine,
  () => park('pine'),
  () => theatre('puppet'),
  () => pagoda('muroji'),
  nio,
  () => greatHall('horyuji'),
  () => greatHall('kongo'),
  () => gate('sanmon'),
  () => avenue(false),
]);

district('ehime-chuyo', [
  matsuyama,
  castleGate,
  () => gate('iron'),
  gondola,
  dogo,
  () => civic('station'),
  () => clock(true),
  () => rail('steam'),
  () => sanctuary('sengen'),
  () => gate('romon'),
  () => pagoda('hokkiji'),
  nio,
  () => castleWall(4),
  () => glazing('art'),
  () => foreignHouse('weathercock'),
  () => train('local'),
  () => museumWing('pottery'),
  () => falls(2, true),
  () => sanctuary('stage'),
  () => gorge('river'),
]);
district('ehime-nanyo', [
  () => keep('ogaki'),
  () => keep('turret'),
  () => village('shukunegi'),
  () => lakeHall(false),
  () => street('narai'),
  () => shimanami('nagahama'),
  () => street('tsumago'),
  () => storehouse('kunimare'),
  () => theatre('uchiko'),
  () => keep('okazaki'),
  () => gate('east'),
  () => teaGarden('iris'),
  () => cypress('atsuta'),
  () => suspension('rainbow'),
  () => street('utsunoya'),
  kaichi,
  () => terraces(true),
  tallLight,
  () => cliffs('reef'),
  () => civicTower('marine'),
]);
district('ehime-toyo', [
  () => keep('gujo'),
  castleGate,
  () => reservoir(3),
  () => shimanami('kurushima'),
  () => strait(false),
  () => shimanami('omishima'),
  () => shimanami('tatara'),
  () => cypress('ise'),
  () => gate('zuishin'),
  () => park('cedar'),
  () => ridge('green'),
  () => glassGallery(true),
  () => shore('island'),
  maritime,
  () => ridge('crags'),
  shrine,
  () => goldMine('mill'),
  () => goldMine('adit'),
  scienceHall,
  () => museumWing('mie'),
]);

district('kochi-aki-muroto', [
  lighthouse,
  () => cliffs('reef'),
  () => rocks('grotto'),
  () => templeHall('nyoraido'),
  hall,
  () => street('utsunoya'),
  () => rocks('sea'),
  () => village('salmon'),
  () => clock(false),
  () => teaGarden('iris'),
]);
district('kochi-kochi-city', [
  () => keep('inuyama'),
  () => castleAnnex('longhouse'),
  castleGate,
  () => museum('art'),
  () => gardenBridge('red'),
  () => village('market'),
  katsurahama,
  ryoma,
  () => glassGallery(false),
  () => pagoda('kofukuji'),
]);
district('kochi-monobe', [
  () => rocks('stalactite'),
  () => museum('rock'),
  () => museum('dolls'),
  zooEntrance,
  () => greatHall('kondo'),
  nio,
  () => castleWall(5),
  () => museumWing('tsu'),
  () => shore('park'),
  () => shimanami('teyui'),
]);
district('kochi-niyodo', [
  capePool,
  () => gorge('canyon'),
  () => falls(2, true),
  () => gorge('river'),
  () => falls(1, false),
  () => lowBridge(7),
  () => museumWing('mie'),
  machiya,
  () => flowerbed('azalea'),
  () => templeHall('betsuin'),
]);
district('kochi-oku-shimanto', [
  () => village('market'),
  marriageRocks,
  shrine,
  () => museumWing('mist'),
  () => museum('media'),
  () => gardenBridge('gallery'),
  () => ridge('green'),
  hall,
  () => lowBridge(4),
  () => sanctuary('takeda'),
]);
district('kochi-reihoku', [
  () => nature('dam'),
  () => reservoir(1),
  () => terraces(false),
  () => cedars(false),
  () => templeHall('nyoraido'),
  () => torii('wood'),
  () => gorge('river'),
  () => falls(3, true),
  () => village('salmon'),
  () => village('straw'),
]);
district('kochi-shimanto-ashizuri', [
  () => lowBridge(8),
  () => lowBridge(6),
  () => lowBridge(5, 3),
  tallLight,
  () => cliffs('tojinbo'),
  () => greatHall('horyuji'),
  () => coastRocks('sandstone'),
  () => biwaMuseum(),
  () => shore('cove'),
  () => valleyBridge(0xd3e5e6),
]);

export function shikokuModel(id: string): Model | undefined {
  return factories.get(id)?.();
}
