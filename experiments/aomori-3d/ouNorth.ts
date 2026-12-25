import { Model, sides } from './model';
import { heritage } from './heritage';
import { peaks } from './peaks';
import { coast } from './coast';
import { waterside } from './waterside';
import { bank, blossom, finial, fort, gallery, kanto } from './ouNorthCity';
import { bridge, figure, tower } from './ouNorthCraft';
import { garden, rocks, train } from './ouNorthScenery';

// Original map IDs are not uniformly prefixed. Match the actual markers, including
// the unprefixed ones in Iwate, and leave unknown markers to the caller.
export function ouNorthModel(id: string): Model | undefined {
  switch (id) {
    case 'iwate-bank':
    case 'takuboku-kenji-kan':
    case 'iwate-kokaido':
    case 'akita-kosaka-office':
    case 'akita-akita-red-brick':
    case 'akita-kodama-brewery':
      return bank(id);
    case 'ishiwari-zakura':
    case 'akita-nekobari':
      return blossom(true, id === 'akita-nekobari');
    case 'koiwai-sakura':
    case 'miracle-pine':
      return blossom(false, id === 'miracle-pine');
    case 'morioka-castle-wall':
    case 'kunohe-castle-wall':
    case 'hashino-third-furnace':
      return fort(false, id !== 'morioka-castle-wall');
    case 'akita-kubota-yagura':
      return fort(true);
    case 'kami-no-hashi':
      return finial();
    case 'konya-banya':
      return tower('banya');
    case 'akita-kanto':
      return kanto();
    case 'akita-akita-museum-art':
    case 'akita-yokote-modern-art':
      return gallery();
    case 'nanshoso':
    case 'akita-towada-hotel':
    case 'akita-ayukawa-school':
      return traditional('fujita-villa');
    case 'morioka-hachimangu':
      return traditional('kushihiki');
    case 'hoonji-rakando':
    case 'chuson-hondo':
    case 'motsuji-jogyodo':
    case 'iwate-tendaiji':
      return traditional('kabushima');
    case 'konjikido':
      return tower('gold');
    case 'old-cover':
    case 'chuson-kyozo':
    case 'benkei-do':
    case 'kappa-hokora':
    case 'takemura-sanso':
    case 'akita-oriyamake':
    case 'densho-itakura':
      return traditional('osore-hot-shed');
    case 'tsukimizaka':
      return garden('cedar');
    case 'motsuji-pond':
      return waterside('aomori-ashinoko');
    case 'motsuji-standing-stone':
      return garden('stone');
    case 'motsuji-yarimizu':
    case 'kappabuchi':
      return waterside('aomori-nenokuchi');
    case 'kikuchi-house':
    case 'goshono-earth-roof':
    case 'akita-ishiguro':
    case 'akita-shinzan-denshokan':
    case 'akita-kuroyu':
    case 'akita-tsurunoyu':
      return tower('thatch');
    case 'yamaguchi-waterwheel':
      return tower('wheel');
    case 'miyamori-bridge':
      return bridge(5);
    case 'akita-janosaki':
      return bridge(3);
    case 'akita-sanzugawa':
      return bridge(1);
    case 'ginga-station':
      return tower('ginga');
    case 'yamanekoken':
    case 'akita-korakukan':
    case 'akita-kosaka-station':
      return traditional('seibien');
    case 'igiris-kaigan':
      return waterside('aomori-senjojiki');
    case 'ryusendo-entrance':
      return rocks('grotto');
    case 'kameiwa':
      return rocks('turtle');
    case 'gekkyuden':
      return rocks('stalactite');
    case 'ryusendo-first-lake':
      return waterside('aomori-aoike');
    case 'ryusendo-third-lake':
      return rocks('lake');
    case 'iwate-volcano':
    case 'akita-chokai':
      return peaks('aomori-iwaki');
    case 'yakibashiri':
      return rocks('lava');
    case 'koiwai-cowshed':
      return tower('barn');
    case 'akita-akitainu-no-sato':
      return tower('dog');
    case 'koiwai-silos':
      return tower('silo');
    case 'jodogahama':
      return peaks('aomori-hotokegaura');
    case 'kitayamazaki':
      return rocks('cliffs');
    case 'anatoishi':
      return rocks('arch');
    case 'kaminari-iwa':
    case 'basenkyo-rocks':
      return rocks('pair');
    case 'goishi-lighthouse':
      return coast('aomori-shiriyazaki');
    case 'ranboya':
    case 'akita-dakigaeri':
      return waterside('aomori-oirase-stream');
    case 'kamaishi-kannon':
      return figure('fish');
    case 'tapic45':
    case 'kosode-ama-center':
    case 'akita-akitainu-kaikan':
    case 'akita-masuda-manga':
    case 'akita-wappa-building':
    case 'akita-namahage-kan':
    case 'akita-oga-gao':
    case 'akita-shirase-museum':
    case 'akita-akita-furusato':
      return modern(id);
    case 'tsurigane-cave':
      return rocks('sea');
    case 'iwate-kuji-amber':
      return figure('amber');
    case 'iwate-karumai-windmill':
      return tower('windmill');
    case 'iwate-tofugaura':
      return waterside('aomori-osuka');
    case 'iwate-taneichi':
      return waterside('aomori-tanesashi');
    case 'akita-akebono':
      return train('blue');
    case 'akita-yuri-rail':
      return train('local');
    case 'akita-resort-shirakami':
      return train('express');
    case 'akita-nanataki':
    case 'akita-naso-falls':
    case 'akita-kawarage-falls':
      return peaks('aomori-kumoi-falls');
    case 'akita-hakka-view':
      return waterside('aomori-towada-lake');
    case 'akita-oyu-circles':
    case 'akita-isedotai-stones':
      return garden('circles');
    case 'akita-osarizawa-tunnel':
      return rocks('mine');
    case 'akita-sekizen':
    case 'akita-kaneko-house':
    case 'akita-ando-brewery':
    case 'akita-ishida-rikichi':
    case 'akita-kura-station':
    case 'akita-sato-mataroku':
      return traditional('kuroishi-komise');
    case 'akita-tonose-wisteria':
      return garden('wisteria');
    case 'akita-hikage-onsen':
    case 'akita-ishimago':
    case 'akita-hinomaru-kura':
    case 'akita-saiya-brewery':
      return traditional('shayokan');
    case 'akita-ani-gondola':
      return train('lift');
    case 'akita-moriyoshi-juhyo':
      return garden('snow');
    case 'akita-odate-railbike':
      return train('bike');
    case 'akita-unshoji-hydrangeas':
      return garden('hydrangeas');
    case 'akita-shirakami-beech':
      return garden('forest');
    case 'akita-kanpuzan-observatory':
      return tower('lookout');
    case 'akita-nyudo-lighthouse':
      return coast('aomori-oma-lighthouse');
    case 'akita-nyudo-latitude':
      return garden('latitude');
    case 'akita-godzilla-rock':
      return rocks('head');
    case 'akita-funoshi-falls':
    case 'akita-mototaki':
      return peaks('aomori-choshi-falls');
    case 'akita-selion':
      return tower('selion');
    case 'akita-senshu-lotus':
      return garden('lotus');
    case 'akita-kisakata-islands':
      return garden('islands');
    case 'akita-shishigahana':
      return waterside('aomori-oirase-ashura');
    case 'akita-hanadate':
      return garden('pasture');
    case 'akita-tatsuko':
      return figure('statue');
    case 'akita-gozaishi-torii':
      return traditional('takayama-inari');
    case 'akita-aoyagi':
      return traditional('ote-mon');
    case 'akita-shusen-lake':
      return garden('trunks');
    case 'akita-omagari-firework':
      return figure('firework');
    case 'akita-yokote-kamakura':
      return tower('snow');
    case 'akita-yokote-castle':
      return traditional('hirosaki-keep');
    case 'akita-kurikoma':
      return peaks('aomori-hakkoda');
    case 'akita-oyasu':
      return rocks('steam');
    case 'akita-kawarage-jigoku':
      return rocks('ash');
    case 'akita-kawatsura':
      return figure('bowl');
    case 'akita-inaniwa':
      return figure('noodles');
    case 'akita-nishimonai':
      return figure('hat');
    case 'akita-inukko':
      return figure('dog');
    default:
      return undefined;
  }
}

function traditional(kind: string) {
  const house = heritage('aomori-' + kind);
  if (house instanceof Model) return house;
}

function modern(id: string) {
  const m = new Model();
  const levels = id === 'kosode-ama-center' || id === 'akita-akitainu-kaikan' ? 3 : 1;
  const white = id === 'akita-oga-gao' || id === 'akita-shirase-museum';
  const color = white ? 0xfffdfa : id === 'akita-wappa-building' ? 0xbd8b58 : 0xabb0b7;
  const h = levels * 0.79 + 0.46;
  m.box(color, 0, h / 2, 0, 4, h, 2);
  for (const s of sides) {
    for (let i = 0; i < levels; i++) {
      m.box(0x244351, 0, 0.725 + i * 0.79, s * 1.013, 3.71, 0.624, 0.055);
      for (let k = -4; k <= 4; k++) m.box(0x669db2, 0.39 * k, 0.761 + i * 0.79, s * 1.044, 0.34, 0.47, 0.027);
    }
  }
  m.box(0x30394a, 0, 0.5, 1.109, 0.758, 1, 0.16);
  m.box(color, 0, 1.037, 1.177, 1.115, 0.128, 0.47);
  m.box(0x627084, 0, h + (id === 'tapic45' ? 0.72 : 0.05), 0, 4.17, 0.13, 2.19).rotation.z =
    id === 'tapic45' ? 0.37 : 0;
  if (id === 'akita-oga-gao') m.oval(0xe2ebef, 0, h, 0.18, 3.99, 1.41, 1.655);
  return m;
}
