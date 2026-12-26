import type { Model } from './model';
import { coast } from './coast';
import { waterside } from './waterside';
import { castleGate, machiya, observatory, furoBridge } from './kiiSites';
import { coastRocks, strait } from './kiiNature';
import { romon } from './kiiTemples';
import { gate, sanctuary } from './fujiTemples';
import { street } from './fujiTown';
import { lake } from './fujiLand';
import { castleWall, cypress, gassho, keep } from './tokaiHeritage';
import { museumWing } from './tokaiCity';
import { canal, sandbar } from './keijiLake';
import { aquarium } from './hanshinCraft';
import { publicHall } from './hanshinCity';
import { village, spaFootbath, gardenBridge } from './hokurikuCraft';
import { cliffs, ibises } from './hokurikuLand';
import { teaGarden } from './hokurikuKanazawa';
import { nature } from './ouSouthLand';
import { civic } from './ouSouthSites';
import { garden, rocks } from './ouNorthScenery';
import { figure } from './ouNorthCraft';
import { shore } from './tokyoBaySites';
import { terminal, suspension } from './tokyoBayPort';
import { kofun } from './kantoEastLand';
import { museum } from './kantoEastCity';
import { rail } from './kantoEastCraft';
import { falls, flowerbed, valleyBridge, ridge } from './kantoNorthNature';
import { torii, statue } from './kantoNorthSacred';
import { locomotive, rocket } from './kantoNorthCity';
import { aoshima, misaki, takachiho, udo } from './kyushuSouthCoast';
import {
  ancientTree,
  buriedTorii,
  ferry,
  launchSite,
  mangrove,
  napoleonRock,
  volcano,
} from './kyushuSouthIslands';

type Factory = () => Model | undefined;
const sites = new Map<string, Factory>();
function district(prefix: string, builders: readonly Factory[]) {
  builders.forEach((build, i) => sites.set(prefix + '-' + String(i + 1).padStart(2, '0'), build));
}
district('miyazaki-central', [
  () => aoshima('washboard'),
  () => aoshima('gate'),
  () => sanctuary('sengen'),
  () => aoshima('palms'),
  () => statue('peace'),
  () => civic('museum'),
  () => gassho('hut'),
  () => cypress('ise'),
  () => torii('wood'),
  () => terminal('airport'),
  () => kofun(true),
  () => museum('rock'),
  () => suspension('path'),
  () => keep('inuyama'),
  () => sanctuary('suwa'),
]);
district('miyazaki-north', [
  () => takachiho('gorge'),
  () => takachiho('fall'),
  () => takachiho('boat'),
  () => takachiho('bridges'),
  () => cypress('atsuta'),
  () => gate('zuishin'),
  () => rocks('grotto'),
  () => observatory(false),
  () => valleyBridge(0xb64927),
  () => rail('trolley'),
  () => castleWall(6),
  () => cliffs('tojinbo'),
  () => coast('aomori-tappi-light'),
  () => cliffs('split'),
  () => village('port'),
]);
district('miyazaki-south', [
  () => udo(true),
  () => udo(false),
  () => romon('kii'),
  () => aoshima('palms'),
  () => shore('beach'),
  castleGate,
  () => cypress('palace'),
  () => village('shukunegi'),
  () => museum('art'),
  furoBridge,
  canal,
  misaki,
  () => coast('aomori-shiriyazaki'),
  () => sanctuary('stage'),
  () => shore('island'),
]);
district('miyazaki-west', [
  () => falls(2, true),
  () => strait('river'),
  () => suspension('path'),
  () => cypress('takayama'),
  () => keep('turret'),
  () => sanctuary('takeda'),
  () => coast('aomori-route339-stairs'),
  () => volcano('kirishima'),
  () => torii('stone'),
  () => lake(2),
  () => lake(4),
  () => nature('crater'),
  () => civic('station'),
  () => teaGarden('iris'),
  furoBridge,
]);
district('kagoshima-chusatsu', [
  () => volcano('sakurajima'),
  ferry,
  buriedTorii,
  spaFootbath,
  () => teaGarden('pavilion'),
  () => museum('rock'),
  () => gate('east'),
  () => figure('statue'),
  publicHall,
  aquarium,
]);
// The three Koshiki markers belong to the island map, retaining numbers 07–09.
district('kagoshima-hoksatsu', [
  () => street('fukushima'),
  () => cypress('takayama'),
  ibises,
  () => strait('canyon'),
  () => valleyBridge(0xd84827),
  () => coast('aomori-oma-lighthouse'),
  () => gardenBridge('bandai'),
  () => cliffs('tojinbo'),
  napoleonRock,
  () => village('merchant'),
]);
district('kagoshima-kirishima', [
  () => sanctuary('sengen'),
  () => torii('red'),
  () => falls(1, true),
  () => civic('station'),
  spaFootbath,
  machiya,
  () => falls(2, false),
  () => street('narai'),
  () => ancientTree('camphor'),
  () => falls(3, true),
]);
district('kagoshima-nansatsu', [
  () => volcano('kaimon'),
  () => lake(1),
  sandbar,
  () => village('inn'),
  () => coast('aomori-tappi-light'),
  () => romon('suzaku'),
  () => village('kaga'),
  () => teaGarden('pine'),
  () => museumWing('plane'),
  () => torii('river'),
]);
district('kagoshima-osumi', [
  () => coast('aomori-oma-lighthouse'),
  () => observatory(true),
  () => falls(1, true),
  () => falls(1, false),
  () => rocks('sea'),
  () => torii('river'),
  () => locomotive(false),
  () => museumWing('plane'),
  () => flowerbed('rose'),
  () => ridge('green'),
]);
district('kagoshima-taneyaku', [
  () => rocket(true),
  launchSite,
  () => rocks('grotto'),
  () => coast('aomori-shiriyazaki'),
  () => museum('rail'),
  () => ancientTree('jomon'),
  () => ancientTree('kigen'),
  () => falls(1, true),
  () => waterside('aomori-oirase-stream'),
  () => volcano('sulphur'),
]);
district('kagoshima-amami', [
  () => shore('cove'),
  mangrove,
  () => cliffs('twin'),
  () => museum('art'),
  () => garden('hydrangeas'),
  () => cliffs('arch'),
  () => coastRocks('shelf'),
  () => rocks('stalactite'),
  () => shore('sand'),
  () => shore('beach'),
]);
export function kyushuSouthModel(id: string): Model | undefined {
  return sites.get(id)?.();
}
