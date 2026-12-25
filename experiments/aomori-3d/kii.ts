import { Model } from './model';
import { heritage } from './heritage';
import { coast } from './coast';
import { storehouse } from './hokkaidoCity';
import { rocks, train } from './ouNorthScenery';
import { nature, park } from './ouSouthLand';
import { torii } from './kantoNorthSacred';
import { flowerbed, valleyBridge } from './kantoNorthNature';
import { suspension, transport } from './tokyoBayPort';
import { monument, shore } from './tokyoBaySites';
import { castleWall, cypress, templeHall } from './tokaiHeritage';
import { village, gardenBridge } from './hokurikuCraft';
import { cliffs, terraces } from './hokurikuLand';
import { gate, sanctuary } from './fujiTemples';
import { street } from './fujiTown';
import { lake } from './fujiLand';
import { greatHall, pagoda, romon, roundHall } from './kiiTemples';
import {
  battery,
  furoBridge,
  greatTorii,
  bronzeBuddha,
  castleGate,
  lanterns,
  machiya,
  observatory,
  promenade,
  tiger,
  wakayamaCastle,
} from './kiiSites';
import { banryutei, cedars, coastRocks, megalith, nachi, strait, wakakusa } from './kiiNature';

type Factory = () => Model | undefined;
const factories = new Map<string, Factory>();
// The atlas uses consecutive local IDs. The map sometimes puts corrected markers last.
function district(prefix: string, models: readonly Factory[]) {
  models.forEach((factory, i) => factories.set(prefix + '-' + String(i + 1).padStart(2, '0'), factory));
}
const old = (type: string) => () => {
  const group = heritage('aomori-' + type);
  return group && new Model().add(group);
};
const stage = () => sanctuary('stage');
const shrine = old('kushihiki');
const vermilion = () => sanctuary('sengen');

district('nara-ikaruga', [
  () => pagoda('horyuji'),
  () => greatHall('horyuji'),
  () => roundHall(false),
  () => templeHall('nyoraido'),
  () => pagoda('hokkiji'),
  old('ote-mon'),
  () => castleWall(6),
  () => templeHall('jimokuji'),
  stage,
  tiger,
  () => sanctuary('kuonji'),
  () => transport('oyama'),
  () => pagoda('east'),
  () => pagoda('west'),
  shrine,
]);
district('nara-nara-city', [
  () => greatHall('todaiji'),
  () => romon('nara'),
  bronzeBuddha,
  stage,
  () => pagoda('kofukuji'),
  vermilion,
  () => lanterns(),
  () => pagoda('yakushiji'),
  () => greatHall('toshodaiji'),
  () => romon('suzaku'),
  machiya,
  () => lake(1),
  wakakusa,
  old('fujita-villa'),
  () => megalith('split'),
]);
district('nara-asuka-uda', [
  () => sanctuary('suwa'),
  () => greatTorii(false),
  stage,
  () => pagoda('tanzan'),
  () => megalith('ishibutai'),
  () => megalith('turtle'),
  () => templeHall('betsuin'),
  () => monument('buddha'),
  () => flowerbed('rose'),
  () => gate('east'),
  () => cypress('atsuta'),
  old('shayokan'),
  () => street('narai'),
  () => pagoda('muroji'),
  () => gate('romon'),
]);
district('nara-yoshino', [
  () => greatHall('zao'),
  () => gate('nio'),
  () => cypress('takayama'),
  () => park('sakura'),
  vermilion,
  () => village('inn'),
  () => templeHall('mieido'),
  () => rocks('stalactite'),
  () => strait('river'),
  () => valleyBridge(0xac462d),
  () => suspension('path'),
  shrine,
  () => cedars(false),
  () => strait('canyon'),
  () => nature('dam'),
]);
district('wakayama-kumano', [
  () => cypress('ise'),
  () => greatTorii(true),
  vermilion,
  () => megalith('gotobiki'),
  () => sanctuary('kunozan'),
  () => pagoda('nachi'),
  nachi,
  () => cedars(true),
  () => strait('steam'),
  old('osore-hot-shed'),
  () => strait('river'),
  () => strait('raft'),
]);
district('wakayama-wakayama-city', [
  wakayamaCastle,
  () => gardenBridge('gallery'),
  castleGate,
  () => templeHall('jimokuji'),
  () => romon('kii'),
  furoBridge,
  () => romon('toshogu'),
  () => gate('romon'),
  vermilion,
  () => coast('aomori-oma-lighthouse'),
  battery,
  promenade,
]);
district('wakayama-koyasan', [
  () => romon('koya'),
  () => roundHall(true),
  () => greatHall('kondo'),
  () => greatHall('kongo'),
  banryutei,
  () => cypress('palace'),
  () => greatHall('lantern'),
  () => gardenBridge('timber'),
  () => lanterns(true),
  () => gate('romon'),
  () => templeHall('betsuin'),
  () => transport('takao'),
]);
district('wakayama-arida-hidaka', [
  () => village('merchant'),
  () => storehouse('kunimare'),
  () => cypress('takayama'),
  old('fujita-villa'),
  () => castleWall(3),
  () => greatHall('toshodaiji'),
  () => gate('nio'),
  () => coastRocks('white'),
  () => coast('aomori-tappi-light'),
  () => park('pine'),
  () => terraces(false),
  () => train('local'),
]);
district('wakayama-shirahama-kushimoto', [
  () => shore('sand'),
  () => cliffs('arch'),
  () => coastRocks('sandstone'),
  () => coastRocks('shelf'),
  () => rocks('sea'),
  () => coast('aomori-shiriyazaki'),
  () => coast('aomori-oma-lighthouse'),
  () => coastRocks('pillars'),
  () => observatory(true),
  () => storehouse('kofuku'),
  () => torii('stone'),
  () => observatory(false),
]);

export function kiiModel(id: string): Model | undefined {
  return factories.get(id)?.();
}
