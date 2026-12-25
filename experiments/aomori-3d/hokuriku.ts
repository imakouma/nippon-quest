import { Model } from './model';
import { coast } from './coast';
import { harbour } from './harbour';
import { heritage } from './heritage';
import { waterside } from './waterside';
import { bank, fort, gallery } from './ouNorthCity';
import { tower } from './ouNorthCraft';
import { garden, rocks, train } from './ouNorthScenery';
import { nature, park } from './ouSouthLand';
import { civic, hall } from './ouSouthSites';
import { boardwalk, flowerBeds } from './kantoEastLand';
import { museum } from './kantoEastCity';
import { rail, stoneBuddha } from './kantoEastCraft';
import { falls, flowerbed, ridge, valleyBridge } from './kantoNorthNature';
import { nikko, torii } from './kantoNorthSacred';
import { float, mill } from './kantoNorthCity';
import { sailingShip, suspension, terminal, warehouse } from './tokyoBayPort';
import { reservoir, shore } from './tokyoBaySites';
import { drumGate, dreamMuseum, stationDome, teaGarden } from './hokurikuKanazawa';
import { alps, cliffs, goldMine, ibises, snowCorridor, terraces } from './hokurikuLand';
import { cityTower, dinosaur, glasses, glassGallery, minatopia, westernGate } from './hokurikuCity';
import { castleAnnex, gardenBridge, spaFootbath, tarai, village } from './hokurikuCraft';

type Maker = () => Model | undefined;
const sites = new Map<string, Maker>();
// Niigata and Sado use named markers. The three other atlases use a separate sequence in each district.
function district(prefix: string, makers: Maker[]) {
  makers.forEach((make, i) => sites.set(prefix + '-' + String(i + 1).padStart(2, '0'), make));
}
const old = (name: string) => () => {
  const m = heritage('aomori-' + name);
  return m instanceof Model ? m : undefined;
};
const shrine = old('kushihiki'),
  temple = old('kabushima'),
  gate = old('osorezan-gate');
const lake = () => waterside('aomori-towada-lake'),
  pond = () => waterside('aomori-aoike'),
  river = () => waterside('aomori-oirase-stream');
const hills = () => ridge('green'),
  castle = () => fort(true),
  wall = () => fort(false, true);
const blossom = () => park('sakura'),
  boat = () => harbour('aomori-towada-cruise');
const shop = () => village('merchant'),
  port = () => village('port');
const niigata: Record<string, Maker> = {
  agano: () => boardwalk(true),
  'bandai-bridge': () => gardenBridge('bandai'),
  bijinbayashi: () => garden('forest'),
  furumachi: () => village('tea'),
  'hakusan-jinja': shrine,
  'hakusan-park': () => teaGarden('iris'),
  honjoji: temple,
  hoshitoge: () => terraces(false),
  hyoko: () => teaGarden('swan'),
  imori: () => garden('lotus'),
  'itoigawa-jade': () => cliffs('jade'),
  'kakizaki-cape': () => nature('cliffs'),
  'kamo-mountain': () => park('hill'),
  'kamo-river': river,
  kasugayama: hills,
  'kasugayama-jinja': old('benten-shrine'),
  'kitakata-wisteria': () => garden('wisteria'),
  kiyotsu: () => cliffs('kiyotsu'),
  'kiyotsu-tunnel': () => goldMine('tunnel'),
  matsunoyama: () => village('inn'),
  mikunikaido: () => village('snow'),
  minatopia,
  'murakami-castle': wall,
  'murakami-machiya': shop,
  myoko: () => alps('myoko'),
  naena: () => falls(2, true),
  'nagaoka-museum': () => hall('castle'),
  'nagaoka-river': () => waterside('aomori-nenokuchi'),
  'northern-culture': old('shayokan'),
  oginjo: () => village('straw'),
  okutadami: () => nature('dam'),
  'okutadami-lake': lake,
  oyashirazu: () => rocks('cliffs'),
  saifukuji: () => hall('kaisan'),
  'sake-hanging': () => village('salmon'),
  'sanjo-museum': () => civic('school'),
  sasagawa: () => cliffs('reef'),
  'sasagawa-boat': boat,
  senami: () => shore('sand'),
  settaya: () => bank('akita-kodama-brewery'),
  'shibata-gate': old('ote-mon'),
  'shibata-keep': old('hirosaki-keep'),
  shimizuen: () => teaGarden('pavilion'),
  'takada-cherry': blossom,
  'takada-yagura': castle,
  teradomari: () => village('market'),
  tochio: () => park('hill'),
  'toki-messe': () => cityTower('messe'),
  'tsubame-museum': () => museum('media'),
  tsukioka: spaFootbath,
  umigatari: () => civic('aquarium'),
  untouan: temple,
  'yahiko-bridge': () => coast('aomori-osore-taikobashi'),
  'yahiko-hall': shrine,
  'yahiko-mountain': hills,
  'yahiko-park': () => park('garden'),
  'yahiko-torii': () => torii('red'),
  'yamamoto-house': old('fujita-villa'),
  yoneyama: () => ridge('twin'),
  yukyuzan: blossom,

  futatsugame: () => cliffs('twin'),
  kitazawa: () => goldMine('mill'),
  onogame: () => shore('island'),
  'sado-doyu': () => cliffs('split'),
  'sado-nogaku': () => castleAnnex('stage'),
  'sado-sodayu': () => goldMine('adit'),
  'sado-tarai': tarai,
  senkakuwan: () => cliffs('reef'),
  shukunegi: () => village('shukunegi'),
  tokinomori: ibises,
};
for (const [key, make] of Object.entries(niigata)) sites.set('niigata-' + key, make);

district('toyama-toyama-city', [
  () => hall('castle'),
  () => gardenBridge('tenmon'),
  () => waterside('aomori-nenokuchi'),
  () => glassGallery(false),
  () => cityTower('cityhall'),
  old('shayokan'),
  port,
  shop,
  float,
  shrine,
  () => glassGallery(true),
  () => alps('kureha'),
]);
district('toyama-tateyama', [
  () => alps('oyama'),
  () => alps('summit'),
  () => civic('station'),
  pond,
  () => rocks('steam'),
  snowCorridor,
  () => nature('wetland'),
  () => falls(2, false),
  () => falls(3, true),
  lake,
  () => reservoir(1),
  shrine,
]);
district('toyama-kurobe', [
  () => valleyBridge(0xc7311d),
  () => rail('trolley'),
  () => waterside('aomori-oirase-ashura'),
  () => civic('station'),
  () => reservoir(2),
  () => waterside('aomori-ashinoko'),
  () => valleyBridge(0xc87938),
  () => valleyBridge(0x3f81a5),
  () => museum('bonsai'),
  () => civic('aquarium'),
  () => shore('beach'),
  () => coast('aomori-shiriyazaki'),
]);
district('toyama-takaoka', [
  temple,
  gate,
  stoneBuddha,
  () => teaGarden('iris'),
  () => village('kaga'),
  shop,
  () => cliffs('ship'),
  () => terminal('pier'),
  () => harbour('aomori-bay-bridge'),
  () => sailingShip(),
  () => museum('tidal'),
  () => hall('kaisan'),
]);
district('toyama-tonami', [
  () => village('straw'),
  () => village('straw'),
  () => tower('thatch'),
  () => flowerBeds('tulips'),
  () => cityTower('tulip'),
  () => park('garden'),
  boat,
  () => village('kaga'),
  gate,
  temple,
  () => garden('lotus'),
  old('iwaki-romon'),
]);

district('ishikawa-kanazawa', [
  () => castleAnnex('gate'),
  castle,
  () => castleAnnex('longhouse'),
  old('ote-mon'),
  () => teaGarden('lantern'),
  () => teaGarden('iris'),
  () => teaGarden('pine'),
  () => teaGarden('spray'),
  dreamMuseum,
  drumGate,
  stationDome,
  () => village('tea'),
  () => castleAnnex('wall'),
  () => village('kaga'),
  westernGate,
]);
district('ishikawa-noto', [
  () => cliffs('ship'),
  () => terraces(true),
  () => shore('sand'),
  () => coast('aomori-tappi-light'),
  () => cliffs('arch'),
  () => rocks('pair'),
  () => cliffs('reef'),
  () => nature('cliffs'),
  () => civic('aquarium'),
  () => gardenBridge('timber'),
  () => suspension('wind'),
  port,
  () => coast('aomori-oma-lighthouse'),
  wall,
  shrine,
]);
district('ishikawa-hakusan', [
  () => alps('hakusan'),
  pond,
  shrine,
  () => torii('wood'),
  () => falls(1, false),
  () => falls(4, true),
  () => village('snow'),
  () => tower('thatch'),
  () => park('hill'),
  () => falls(2, false),
  river,
  () => nature('dam'),
  lake,
  () => civic('octagon'),
  () => flowerBeds('lily'),
]);
district('ishikawa-kaga', [
  () => village('inn'),
  old('osore-hot-shed'),
  () => gardenBridge('timber'),
  () => valleyBridge(0xb34271),
  river,
  () => village('kaga'),
  () => waterside('aomori-ashinoko'),
  () => civic('glass'),
  temple,
  gallery,
  () => terminal('airport'),
  () => hall('zuihoden'),
  () => ridge('crags'),
  wall,
  () => museum('rail'),
]);

district('fukui-fukui-sakai', [
  () => cliffs('tojinbo'),
  () => cliffs('twin'),
  () => gardenBridge('red'),
  () => cliffs('reef'),
  old('hirosaki-keep'),
  port,
  () => bank('iwate-kokaido'),
  () => civic('aquarium'),
  spaFootbath,
  () => fort(false),
  () => gardenBridge('gallery'),
  () => teaGarden('pavilion'),
  old('fujita-villa'),
  shop,
  old('iwaki-romon'),
]);
district('fukui-eichoji', [
  gate,
  temple,
  () => hall('kaisan'),
  () => dinosaur(true),
  () => dinosaur(false),
  () => torii('stone'),
  () => park('cedar'),
  castle,
  () => village('market'),
  pond,
  river,
  lake,
  () => reservoir(1),
  () => falls(2, true),
  () => ridge('twin'),
]);
district('fukui-tannan', [
  glasses,
  () => flowerbed('azalea'),
  () => park('garden'),
  temple,
  () => museum('art'),
  old('benten-shrine'),
  () => civic('museum'),
  () => mill(false),
  () => village('kaga'),
  shrine,
  () => teaGarden('iris'),
  () => rocks('cliffs'),
  () => coast('aomori-shiriyazaki'),
  () => cliffs('arch'),
  () => train('local'),
]);
district('fukui-wakasa', [
  shrine,
  () => torii('red'),
  warehouse,
  () => park('pine'),
  () => sailingShip(true),
  () => nature('islands'),
  () => tower('lookout'),
  lake,
  () => shore('beach'),
  () => cliffs('arch'),
  boat,
  port,
  temple,
  () => nikko('three'),
  () => village('snow'),
]);

export function hokurikuModel(id: string): Model | undefined {
  return sites.get(id)?.();
}
