import { Model } from './model';
import { coast } from './coast';
import { heritage } from './heritage';
import { peaks } from './peaks';
import { waterside } from './waterside';
import { bank, fort, gallery } from './ouNorthCity';
import { bridge, tower } from './ouNorthCraft';
import { garden, rocks, train } from './ouNorthScenery';
import { civic, hall } from './ouSouthSites';
import { nature, park, symbol } from './ouSouthLand';
import { broadcast, glazing, highrise, marunouchi, yoyogi } from './tokyoBaySkyline';
import { gate, sailingShip, suspension, terminal, transport, warehouse, wheel } from './tokyoBayPort';
import { diet, monument, palaceBridge, reservoir, rocket, shore, torii } from './tokyoBaySites';

const models = new Map<string, () => Model | undefined>();
// Each atlas district has ten numbered markers. Expand those exact keys once so
// an unknown object cannot inherit a model from the next district.
function district(prefix: string, ...factories: (() => Model | undefined)[]) {
  factories.forEach((make, i) => models.set(prefix + '-' + String(i + 1).padStart(2, '0'), make));
}
function traditional(id: string) {
  return () => {
    const model = heritage('aomori-' + id);
    return model instanceof Model ? model : undefined;
  };
}

district(
  'tokyo-central',
  marunouchi,
  palaceBridge,
  () => fort(true),
  traditional('ote-mon'),
  () => broadcast(false),
  () => glazing('forum'),
  diet,
  () => glazing('art'),
  () => highrise('mori'),
  () => bank('akita-akita-red-brick'),
);
district(
  'tokyo-east',
  () => broadcast(true),
  () => gate(false),
  traditional('kabushima'),
  () => hall('pagoda'),
  () => coast('aomori-osore-taikobashi'),
  () => civic('museum'),
  gallery,
  () => civic('octagon'),
  () => civic('glass'),
  traditional('benten-shrine'),
);
district(
  'tokyo-west-north',
  () => highrise('metro'),
  () => glazing('garden'),
  () => torii(false),
  traditional('kushihiki'),
  yoyogi,
  () => monument('dog'),
  () => highrise('sunshine'),
  () => civic('school'),
  () => bank('iwate-kokaido'),
  traditional('seibien'),
);
district(
  'tokyo-bay',
  () => suspension('rainbow'),
  () => terminal('tv'),
  () => civic('glass'),
  () => terminal('expo'),
  () => shore('park'),
  () => terminal('market'),
  traditional('kabushima'),
  traditional('kushihiki'),
  () => terminal('airport'),
  () => civic('aquarium'),
);
district(
  'tokyo-tama',
  () => peaks('aomori-iwaki'),
  traditional('kabushima'),
  () => transport('takao'),
  traditional('kushihiki'),
  () => civic('museum'),
  traditional('osore-hot-shed'),
  () => park('field'),
  () => waterside('aomori-ashinoko'),
  () => reservoir(1),
  () => reservoir(2),
);
district(
  'tokyo-islands',
  () => nature('azuma'),
  () => rocks('lava'),
  () => coast('aomori-oma-lighthouse'),
  () => monument('moyai'),
  () => shore('sand'),
  () => shore('spring'),
  () => peaks('aomori-hakkoda'),
  () => peaks('aomori-kumoi-falls'),
  () => shore('beach'),
  () => shore('cove'),
);
district(
  'kanagawa-yokohama-kawasaki',
  warehouse,
  () => highrise('landmark'),
  () => glazing('pacifico'),
  () => terminal('pier'),
  () => sailingShip(),
  () => gate(true),
  () => bank('iwate-bank'),
  traditional('kabushima'),
  traditional('osorezan-gate'),
  () => tower('thatch'),
);
district(
  'kanagawa-hakone',
  traditional('hirosaki-keep'),
  traditional('ote-mon'),
  () => waterside('aomori-towada-lake'),
  () => torii(true),
  traditional('kabushima'),
  () => rocks('steam'),
  () => train('lift'),
  traditional('osorezan-gate'),
  () => fort(false, true),
  () => rocks('pair'),
);
district(
  'kanagawa-shonan',
  () => monument('buddha'),
  traditional('iwaki-romon'),
  () => coast('aomori-osore-taikobashi'),
  traditional('kushihiki'),
  traditional('osorezan-gate'),
  () => tower('selion'),
  () => rocks('grotto'),
  () => bridge(4),
  () => transport('enoden'),
  () => shore('sand'),
);
district(
  'kanagawa-tanzawa',
  () => peaks('aomori-iwaki'),
  traditional('benten-shrine'),
  traditional('kushihiki'),
  () => transport('oyama'),
  () => reservoir(3),
  () => reservoir(4),
  () => suspension('path'),
  () => suspension('wind'),
  () => peaks('aomori-hakkoda'),
  () => garden('forest'),
);
district(
  'kanagawa-sagami',
  () => reservoir(5),
  () => reservoir(6),
  wheel,
  () => reservoir(7),
  () => reservoir(8),
  () => reservoir(9),
  () => reservoir(10),
  () => garden('lotus'),
  () => symbol('tower'),
  rocket,
);
district(
  'kanagawa-miura',
  () => coast('aomori-shiriyazaki'),
  () => coast('aomori-tappi-light'),
  () => coast('aomori-oma-lighthouse'),
  () => rocks('sea'),
  () => nature('cliffs'),
  () => sailingShip(true),
  gallery,
  () => civic('museum'),
  () => shore('island'),
  () => shore('beach'),
);
district(
  'kanagawa-ashigara',
  () => peaks('aomori-choshi-falls'),
  () => reservoir(11),
  () => reservoir(12),
  traditional('kushihiki'),
  traditional('osorezan-gate'),
  () => monument('geta'),
  traditional('fujita-villa'),
  () => park('garden'),
  () => peaks('aomori-iwaki'),
  () => transport('steam'),
);

export function tokyoBayModel(id: string): Model | undefined {
  return models.get(id)?.();
}
