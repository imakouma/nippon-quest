import { Model, ivory, sides } from './model';
import { coast } from './coast';
import { falls, ridge, valleyBridge } from './kantoNorthNature';
import { museum } from './kantoEastCity';
import { potteryRoad, terraces } from './tokaiCraft';
import { village } from './hokurikuCraft';
import { cliffs } from './hokurikuLand';
import { foreignHouse } from './hanshinPort';
import { rocks } from './ouNorthScenery';
import { nature } from './ouSouthLand';

import { observatory } from './kiiSites';
import { lake } from './fujiLand';
import { gusuku, shureimon, stoneGate, villas } from './okinawaRyukyu';
import { beach, reefBridge, shoreRocks, wharf } from './okinawaSea';
import { churaumi, forest, yanbaru } from './okinawaNature';

function memorial(tower: boolean) {
  const m = new Model();
  m.oval(0x69a045, 0, 0.113, 0, 4.636, 0.234, 2.87);
  if (tower) {
    m.box(0xa4a091, 0, 0.325, 0, 2.06, 0.31, 1.144);
    m.box(0xafaba3, 0, 1.183, 0, 0.872, 1.552, 0.537);
    m.box(0x564e4a, 0, 1.26, 0.28, 0.298, 1.045, 0.034);
    for (let i = -4; i <= 4; i++)
      m.oval(i % 2 ? ivory : 0xffc263, i * 0.25, 0.519, 0.558, 0.219, 0.183, 0.242);
  } else {
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.285;
      m.box(
        0x3d4247,
        1.773 * Math.sin(a),
        0.578,
        0.536 - 1.56 * Math.cos(a),
        0.459,
        0.864,
        0.124,
      ).rotation.y = -a;
    }
    m.oval(0x819291, 0, 0.27, 0.394, 1.636, 0.257, 1.312);
    m.oval(0x267b99, 0, 0.347, 0.394, 1.473, 0.123, 1.232);
    m.oval(0xeb8838, 0, 0.542, 0.394, 0.206, 0.392, 0.228);
  }
  return m;
}
function civic(nago: boolean) {
  const m = new Model(),
    color = nago ? 0xb37356 : 0xd1c6b1;
  m.box(color, 0, 1.026, 0, 4.867, 2.051, 2.368);
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const y = 0.481 + j * 0.577;
      m.box(0x314956, 0, y, s * 1.197, 4.48, 0.366, 0.12);
      m.box(color, 0, y - 0.213, s * 1.261, 4.827, 0.115, 0.398);
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.422;
        m.box(color, x, y, s * 1.285, 0.132, 0.541, 0.174);
        if (nago && (i + j) % 3 === 0) m.oval(0x517838, x, y, s * 1.434, 0.361, 0.468, 0.266);
      }
    }
  }
  m.box(ivory, 0, 2.053, 0, 4.972, 0.127, 2.618);
  m.box(color, -0.574, 2.341, 0, 2.812, 0.561, 1.674);
  return m;
}

type Factory = () => Model | undefined;
const factories = new Map<string, Factory>();
// Mainland and island maps share this catalogue and its original district numbers.
function district(prefix: string, models: readonly Factory[]) {
  models.forEach((build, i) =>
    factories.set('okinawa-' + prefix + '-' + String(i + 1).padStart(2, '0'), build),
  );
}
const lighthouse = () => coast('aomori-shiriyazaki');
const home = () => villas('single');
const hamlet = () => villas('village');
const cave = () => rocks('stalactite');

district('naha', [
  shureimon,
  () => stoneGate('kankai'),
  () => stoneGate('sonohyan'),
  () => villas('tomb'),
  () => villas('lane'),
  () => village('market'),
  () => villas('shrine'),
  () => beach('city'),
  () => civic(false),
  () => beach('sun'),
]);
district('central', [
  () => gusuku(2),
  () => gusuku(3),
  () => stoneGate('zakimi'),
  home,
  () => potteryRoad('kiln'),
  () => foreignHouse('settlement'),
  () => reefBridge('road'),
  () => reefBridge('hamahiga'),
  lighthouse,
  () => museum('media'),
]);
district('south', [
  () => shoreRocks('sacred'),
  cave,
  () => forest('banyan'),
  () => gusuku(1),
  () => reefBridge('nirai'),
  () => beach('rocks'),
  () => museum('art'),
  () => memorial(false),
  () => memorial(true),
  () => cliffs('reef'),
]);
district('nago-motobu', [
  churaumi,
  terraces,
  () => beach('north'),
  () => forest('fukugi'),
  () => gusuku(3),
  () => stoneGate('heirou'),
  () => reefBridge('kouri'),
  () => shoreRocks('heart'),
  () => civic(true),
  () => ridge('green'),
]);
district('yanbaru', [
  () => cliffs('split'),
  () => shoreRocks('limestone'),
  yanbaru,
  () => falls(2, false),
  () => valleyBridge(0xbd4c29),
  () => village('straw'),
  () => forest('mangrove'),
  () => forest('walkway'),
  () => falls(1, true),
  () => nature('dam'),
]);
district('west-east-coast', [
  () => shoreRocks('elephant'),
  () => cliffs('reef'),
  () => rocks('sea'),
  () => observatory(true),
  home,
  () => beach('moon'),
  () => stoneGate('sonohyan'),
  () => rocks('grotto'),
  () => lake(2),
  () => beach('coral'),
]);
district('outlying-islands', [
  () => beach('lagoon'),
  () => reefBridge('aka'),
  home,
  () => beach('coral'),
  () => ridge('crags'),
  () => cliffs('tojinbo'),
  () => forest('pine'),
  () => gusuku(2),
  () => beach('rocks'),
  hamlet,
  cave,
  wharf,
]);
district('kume', [
  () => beach('hatenohama'),
  () => shoreRocks('hex'),
  () => rocks('arch'),
  () => gusuku(2),
  () => gusuku(1),
  home,
  () => cliffs('reef'),
  () => beach('atoll'),
  () => coast('aomori-tappi-light'),
  () => reefBridge('ou'),
]);
district('miyako', [
  lighthouse,
  () => cliffs('reef'),
  () => reefBridge('irabu'),
  () => reefBridge('ikema'),
  () => reefBridge('kurima'),
  () => beach('coral'),
  () => rocks('lake'),
  () => beach('rocks'),
  () => observatory(false),
  () => shoreRocks('notch'),
]);
district('yaeyama', [
  () => beach('kabira'),
  lighthouse,
  cave,
  hamlet,
  () => beach('lagoon'),
  () => falls(1, false),
  () => forest('mangrove'),
  () => forest('sugarcane'),
  () => beach('north'),
  () => shoreRocks('standing'),
]);

export function okinawaModel(id: string): Model | undefined {
  return factories.get(id)?.();
}
