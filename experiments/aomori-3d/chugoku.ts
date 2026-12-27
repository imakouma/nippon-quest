import type { Model } from './model';
import { coast } from './coast';
import { shrineWalk, itsukushimaGate, blackKeep } from './chugokuHeritage';
import { karst, okiCoast } from './chugokuNature';
import { cenotaph, kintai, peaceDome, peaceMuseum, submarine, tomonoura, xavier } from './chugokuCity';
import { sanin } from './chugokuSanin';
import { museum } from './kantoEastCity';
import { flowerBeds, kofun } from './kantoEastLand';
import { falls, flowerbed, ridge, valleyBridge } from './kantoNorthNature';
import { nikko } from './kantoNorthSacred';
import { locomotive, mill } from './kantoNorthCity';
import { lake } from './fujiLand';
import { riverBoat } from './fujiRiver';
import { gate, sanctuary } from './fujiTemples';
import { kaichi, street, furnace } from './fujiTown';
import { civic, hall } from './ouSouthSites';
import { nature } from './ouSouthLand';
import { garden, rocks } from './ouNorthScenery';
import { museumWing, planetarium } from './tokaiCity';
import { potteryRoad } from './tokaiCraft';
import { castleWall, cypress, gassho, keep, templeHall } from './tokaiHeritage';
import { terminal, suspension, warehouse } from './tokyoBayPort';
import { shore } from './tokyoBaySites';
import { glazing } from './tokyoBaySkyline';
import { aquarium } from './hanshinCraft';
import { castle, publicHall } from './hanshinCity';
import { foreignHouse, maritime, strait as seaBridge } from './hanshinPort';
import { castleAnnex, gardenBridge, spaFootbath, village } from './hokurikuCraft';
import { teaGarden } from './hokurikuKanazawa';
import { cliffs, terraces } from './hokurikuLand';
import { machiya, castleGate, furoBridge, greatTorii, observatory } from './kiiSites';
import { coastRocks, strait } from './kiiNature';
import { greatHall, pagoda, romon } from './kiiTemples';
import { avenue, canal } from './keijiLake';
import { tahoto, toriiRow } from './keijiTemples';

// Match the two-digit site numbers in the atlas, regardless of object order in Tiled.
type Factory = () => Model | undefined;
const sites = new Map<string, Factory>();
function district(prefix: string, makers: readonly Factory[]) {
  makers.forEach((make, i) => sites.set(prefix + '-' + String(i + 1).padStart(2, '0'), make));
}
for (const [prefix, makers] of Object.entries(sanin)) district(prefix, makers);
district('okayama-bizen', [
  () => blackKeep('okayama'),
  () => keep('turret'),
  () => teaGarden('pavilion'),
  () => teaGarden('pine'),
  () => cypress('atsuta'),
  () => shrineWalk(false),
  () => gate('zuishin'),
  () => kofun(true),
  () => sanctuary('sengen'),
  () => greatTorii(false),
  () => templeHall('mieido'),
  () => castleAnnex('wall'),
  () => museumWing('pottery'),
  () => potteryRoad('kiln'),
  () => observatory(false),
  () => terminal('pier'),
  () => mill(true),
  furnace,
  () => terminal('market'),
  () => museum('art'),
]);
district('okayama-bichu', [
  canal,
  furoBridge,
  publicHall,
  () => village('salmon'),
  warehouse,
  () => ridge('green'),
  () => seaBridge(false),
  () => cypress('takayama'),
  () => gate('taiko'),
  () => pagoda('horyuji'),
  () => keep('inuyama'),
  () => castleWall(6),
  () => village('tea'),
  kaichi,
  () => village('merchant'),
  () => rocks('grotto'),
  () => rocks('stalactite'),
  machiya,
  planetarium,
  () => village('port'),
]);
district('okayama-mimasaka', [
  () => castleWall(6),
  () => keep('turret'),
  () => teaGarden('swan'),
  () => street('tsumago'),
  () => museum('dolls'),
  () => locomotive(true),
  () => village('merchant'),
  () => falls(2, true),
  () => garden('pasture'),
  () => ridge('green'),
  () => flowerBeds('phlox'),
  spaFootbath,
  () => nature('dam'),
  () => lake(1),
  () => strait('canyon'),
  () => hall('inn'),
  () => street('narai'),
  () => gassho('hut'),
  () => avenue(true),
  () => village('inn'),
]);
district('hiroshima-hiroshima-miyajima', [
  peaceDome,
  peaceMuseum,
  cenotaph,
  () => blackKeep('hiroshima'),
  () => teaGarden('pine'),
  furoBridge,
  warehouse,
  itsukushimaGate,
  () => shrineWalk(true),
  () => greatHall('horyuji'),
  () => nikko('five'),
  () => ridge('crags'),
]);
district('hiroshima-bingo', [
  () => castle(true),
  castleGate,
  tomonoura,
  () => village('shukunegi'),
  () => sanctuary('stage'),
  () => sanctuary('kuonji'),
  () => tahoto(false),
  () => seaBridge(true),
  () => suspension('path'),
  () => nikko('gate'),
  () => castleWall(3),
  () => flowerBeds('canola'),
]);
district('hiroshima-kure-takehara', [
  maritime,
  submarine,
  () => foreignHouse('mint'),
  () => valleyBridge(0xcd3628),
  () => village('port'),
  tomonoura,
  () => street('fukushima'),
  () => sanctuary('stage'),
  () => village('merchant'),
  () => village('salmon'),
  publicHall,
  () => nature('islands'),
]);
district('hiroshima-geihoku', [
  () => strait('canyon'),
  () => falls(3, false),
  () => cliffs('kiyotsu'),
  riverBoat,
  () => nature('dam'),
  () => lake(3),
  () => ridge('green'),
  () => village('inn'),
  () => castleWall(5),
  () => garden('stone'),
  () => gassho('hut'),
  () => nature('wetland'),
]);
district('hiroshima-bihoku', [
  () => valleyBridge(0xb74334),
  () => museum('dolls'),
  () => museum('art'),
  () => village('merchant'),
  () => flowerBeds('rose'),
  () => gassho('wada'),
  () => rocks('arch'),
  () => lake(0),
  () => gardenBridge('red'),
  () => nature('cave'),
  () => ridge('twin'),
  () => nature('marsh'),
]);
district('yamaguchi-central', [
  () => pagoda('muroji'),
  () => templeHall('nyoraido'),
  xavier,
  () => gate('sanmon'),
  () => greatHall('kondo'),
  () => strait('river'),
  () => civic('clock'),
  spaFootbath,
  () => templeHall('betsuin'),
  () => teaGarden('iris'),
  () => sanctuary('sengen'),
  () => gate('romon'),
  () => teaGarden('pavilion'),
  () => greatHall('toshodaiji'),
  () => gate('nio'),
]);
district('yamaguchi-east', [
  kintai,
  () => blackKeep('iwakuni'),
  () => cypress('takayama'),
  () => lake(1),
  () => sanctuary('suwa'),
  () => village('merchant'),
  machiya,
  () => suspension('wind'),
  () => shore('beach'),
  () => foreignHouse('mint'),
  furnace,
  () => museum('art'),
  () => sanctuary('takeda'),
  () => shore('cove'),
  () => flowerbed('plum'),
]);
district('yamaguchi-north', [
  () => street('utsunoya'),
  () => village('shukunegi'),
  kaichi,
  () => castleWall(4),
  () => gassho('hut'),
  () => cypress('ise'),
  () => templeHall('mieido'),
  () => gate('nio'),
  furnace,
  () => shore('park'),
  () => okiCoast('tuff'),
  () => toriiRow(false),
  () => coastRocks('pillars'),
  () => terraces(true),
  () => village('inn'),
]);
district('yamaguchi-west', [
  () => romon('suzaku'),
  () => seaBridge(false),
  aquarium,
  () => terminal('market'),
  () => foreignHouse('settlement'),
  () => civic('octagon'),
  () => templeHall('nyoraido'),
  () => gardenBridge('bandai'),
  () => coast('aomori-tappi-light'),
  () => karst(false),
  () => rocks('grotto'),
  () => karst(true),
  () => lake(2),
  () => glazing('garden'),
  publicHall,
]);

export function chugokuModel(id: string): Model | undefined {
  return sites.get(id)?.();
}
