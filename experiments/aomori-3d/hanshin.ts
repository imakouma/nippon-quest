import { Model, sides } from './model';
import { heritage } from './heritage';
import { coast } from './coast';
import { harbour } from './harbour';
import { bank } from './ouNorthCity';
import { train } from './ouNorthScenery';
import { nature } from './ouSouthLand';
import { civic, hall } from './ouSouthSites';
import { kofun, flowerBeds } from './kantoEastLand';
import { museum, marineStadium } from './kantoEastCity';
import { torii } from './kantoEastCraft';
import { falls, valleyBridge } from './kantoNorthNature';
import { nikko, torii as stoneTorii } from './kantoNorthSacred';
import { float } from './kantoNorthCity';
import { glazing, highrise } from './tokyoBaySkyline';
import { gate as portGate, suspension, terminal, wheel } from './tokyoBayPort';
import { shore } from './tokyoBaySites';
import { castleAnnex, village } from './hokurikuCraft';
import { teaGarden } from './hokurikuKanazawa';
import { cliffs } from './hokurikuLand';
import { glassGallery } from './hokurikuCity';
import { gate, sanctuary } from './fujiTemples';
import { street } from './fujiTown';
import { castleWall, cypress, gassho, keep, templeHall } from './tokaiHeritage';
import { museumWing } from './tokaiCity';
import { castle, highTower, publicHall, tsutenkaku } from './hanshinCity';
import { gardens, maritime, portTower, strait, foreignHouse } from './hanshinPort';
import { aquarium, ebisu, expo, clockTower, rugby, tahoto } from './hanshinCraft';

type Maker = () => Model | undefined;
const catalog = new Map<string, Maker>();
// Atlas suffixes are stable even where Tiled's layer order differs from the district order.
function district(prefix: string, makers: readonly Maker[]) {
  makers.forEach((make, i) => catalog.set(prefix + '-' + String(i + 1).padStart(2, '0'), make));
}
const old = (kind: string) => () => {
  const site = heritage('aomori-' + kind);
  return site && new Model().add(site);
};
const shrine = old('kushihiki'),
  red = old('benten-shrine'),
  merchant = old('shayokan'),
  gatehouse = old('ote-mon');
const arch = () => coast('aomori-osore-taikobashi');
const stone = () => stoneTorii('stone');
const shoin = () => cypress('palace');
const museumHall = () => civic('museum');

district('osaka-city', [
  () => castle(false),
  gatehouse,
  publicHall,
  tsutenkaku,
  () => highTower(false),
  () => highTower(true),
  aquarium,
  wheel,
  ebisu,
  () => nikko('five'),
  arch,
  () => museum('art'),
]);
district('osaka-hokusetsu', [
  expo,
  () => teaGarden('pine'),
  () => museum('media'),
  wheel,
  () => falls(1, false),
  () => templeHall('jimokuji'),
  () => templeHall('nyoraido'),
  () => gate('sanmon'),
  () => gassho('wada'),
  () => museumWing('pottery'),
  old('fujita-villa'),
  () => castleWall(2),
]);
district('osaka-kita-kawachi', [
  () => templeHall('betsuin'),
  () => gate('romon'),
  merchant,
  () => village('merchant'),
  wheel,
  shrine,
  () => suspension('path'),
  () => cliffs('ship'),
  museumHall,
  old('kabushima'),
]);
district('osaka-naka-kawachi', [
  red,
  stone,
  rugby,
  old('seibien'),
  shrine,
  () => torii('vermilion'),
  () => glazing('art'),
  () => templeHall('mieido'),
  () => museum('rock'),
  () => kofun(true),
]);
district('osaka-minami-kawachi', [
  () => street('narai'),
  merchant,
  () => templeHall('betsuin'),
  () => templeHall('shohoji'),
  () => templeHall('nyoraido'),
  () => tahoto(true),
  () => tahoto(false),
  () => kofun(false),
  () => museumWing('mist'),
  () => nature('dam'),
]);
district('osaka-senshu', [
  () => {
    const m = kofun(true);
    m.oval(0x348783, 0, 0.058, 0, 4.878, 0.17, 3.184);
    return m;
  },
  museumHall,
  red,
  () => coast('aomori-oma-lighthouse'),
  () => village('salmon'),
  () => keep('okazaki'),
  gatehouse,
  float,
  () => terminal('airport'),
  () => highrise('landmark'),
]);

district('hyogo-kobe', [
  portTower,
  maritime,
  () => foreignHouse('weathercock'),
  () => foreignHouse('mint'),
  () => portGate(true),
  () => foreignHouse('settlement'),
  () => strait(false),
  () => train('lift'),
  () => falls(2, true),
  () => village('inn'),
]);
district('hyogo-hanshin', [
  () => {
    const m = marineStadium();
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14;
      m.oval(
        i % 2 ? 0x40783a : 0x4a8d34,
        Math.sin(a) * 2.159,
        0.592,
        Math.cos(a) * 2.159,
        0.541,
        0.792 + 0.283 * Math.sin(i * 2.45),
        0.499,
      );
    }
    m.box(0x324f49, 0, 1.133, 1.927, 2.282, 0.157, 0.853);
    return m;
  },
  red,
  old('iwaki-romon'),
  () => museumWing('tsu'),
  () => bank('akita-kosaka-office'),
  () => museum('media'),
  () => keep('ogaki'),
  () => bank('iwate-kokaido'),
  merchant,
  old('fujita-villa'),
]);
district('hyogo-harima', [
  () => castle(true),
  () => castleAnnex('gate'),
  () => sanctuary('stage'),
  () => teaGarden('pavilion'),
  () => keep('turret'),
  () => clockTower(true),
  gatehouse,
  stone,
  () => street('tsumago'),
  () => cliffs('ship'),
]);
district('hyogo-tajima', [
  () => castleWall(4),
  () => clockTower(false),
  () => castleWall(3),
  () => village('shukunegi'),
  arch,
  () => hall('inn'),
  () => cliffs('tojinbo'),
  () => shore('beach'),
  () => coast('aomori-shiriyazaki'),
  () => valleyBridge(0xac432d),
]);
district('hyogo-tamba', [
  shoin,
  () => castleWall(2),
  () => village('merchant'),
  old('seibien'),
  () => bank('akita-akita-red-brick'),
  () => street('utsunoya'),
  () => templeHall('jimokuji'),
  () => templeHall('mieido'),
  () => castleAnnex('gate'),
  () => {
    const m = arch();
    if (!m) return;
    m.post(0x76432b, -1.351, 1.21, -0.42, 0.366, 1.968);
    for (const s of sides) {
      m.oval(0x488443, -1.351 + s * 0.361, 2.15, -0.42, 1.285, 1.257, 1.38);
      m.beam(0x77422b, [-1.351, 1.018, -0.421], [s * 1.076, 0.408, -0.334], 0.183);
    }
    return m;
  },
]);
district('hyogo-awaji', [
  gardens,
  () => glazing('garden'),
  () => flowerBeds('canola'),
  shrine,
  stone,
  () => castleWall(3),
  () => strait(true),
  () => coast('aomori-tappi-light'),
  () => harbour('aomori-towada-cruise'),
  () => glassGallery(false),
]);

export function hanshinModel(id: string): Model | undefined {
  return catalog.get(id)?.();
}
