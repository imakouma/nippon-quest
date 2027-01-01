/** 装備は本編の3Dモデルを撮影する。消耗品・素材・大事なものは、産地ごとの色と形で立体的に描く。 */
import type { Item } from '../core/content/schemas';
import { itemIllustration } from './itemIllustration';
import type { Grid } from './grid';
import { renderItemGrid, type ItemShape, type Pal } from './itemIconGrid';
import { NQ, shadeOf } from './palette';
import type { EquipSlot } from '../core/progression/inventory';
import { gearPortraitUrl } from './aomoriAvatar/gearPortrait';

export { ITEM_ICON_SIZE, type ItemShape } from './itemIconGrid';

type GridItem = { id: string; kind: Exclude<Item['kind'], EquipSlot> };

export function hasItemGrid(kind: Item['kind']): kind is GridItem['kind'] {
  return kind === 'key' || kind === 'consumable' || kind === 'material';
}

const pal = (a: string, b: string = shadeOf(a), c: string = NQ.leaf): Pal => ({ a, b, c });

/** 焼きもの：産地ごとの色（ゆう薬・もよう） */
const POTTERY: Readonly<Record<string, Pal>> = {
  setoyaki: pal(NQ.white, NQ.blue, NQ.sky),
  tokonameyaki: pal(NQ.brick, NQ.amber, NQ.sand),
  minoyaki: pal(NQ.green, NQ.beige, NQ.brown),
  kutaniyaki: pal(NQ.gold, NQ.green, NQ.red),
  tobeyaki: pal(NQ.white, NQ.navy, NQ.sky),
  koishiwarayaki: pal(NQ.tan, NQ.brown, NQ.beige),
  kasamayaki: pal(NQ.amber, NQ.brown, NQ.sand),
  satsumayaki: pal(NQ.cream, NQ.gold, NQ.red),
  bankoyaki: pal(NQ.brown, NQ.bark, NQ.sand),
  aritayaki: pal(NQ.white, NQ.blue, NQ.red),
  hasamiyaki: pal(NQ.paper, NQ.azure, NQ.navy),
  bizenyaki: pal(NQ.brick, NQ.bark, NQ.amber),
  ontayaki: pal(NQ.sand, NQ.brown, NQ.cream),
  hagiyaki: pal(NQ.beige, NQ.blush, NQ.tan),
  mashikoyaki: pal(NQ.amber, NQ.bark, NQ.cream),
  shigarakiyaki: pal(NQ.tan, NQ.brown, NQ.green),
};

/** ぬりもの：産地ごとの色 */
const LACQUER: Readonly<Record<string, Pal>> = {
  'tsugaru-nuri': pal(NQ.bark, NQ.red, NQ.gold),
  wajimanuri: pal(NQ.red, NQ.gold, NQ.bark),
  wakasanuri: pal(NQ.bark, NQ.gold, NQ.cream),
  'kishu-shikki': pal(NQ.red, NQ.bark, NQ.gold),
  'kiso-shikki': pal(NQ.brick, NQ.gold, NQ.bark),
};

/** id（県の名前を のぞいた部分）→ かたち と 色。上から順に くらべる */
const RULES: readonly [RegExp, ItemShape, Pal | ((id: string) => Pal)][] = [
  [/^fragment$/, 'shard', pal(NQ.azure, NQ.ice)],
  [/^core$/, 'pearl', pal(NQ.violet, NQ.gold)],
  [/^buna-no-mi$/, 'cluster', pal(NQ.brown, NQ.tan)],
  [/^komakusa$/, 'herb', pal(NQ.blush, NQ.berry)],
  [/omamori$/, 'amulet', pal(NQ.red, NQ.gold)],
  [/^mana-mizu$/, 'bottle', pal(NQ.azure, NQ.ice, NQ.silver)],
  [/^mana-drink$/, 'drinkCan', pal(NQ.orange, NQ.cloud, NQ.cream)],
  [/^mana-elixir$/, 'elixirFlask', pal(NQ.violet, NQ.gold, NQ.lavender)],
  [/^knowledge-talisman-kokugo$/, 'knowledgeTalisman', pal(NQ.blush, NQ.brick)],
  [/^knowledge-talisman-sansu$/, 'knowledgeTalisman', pal(NQ.cream, NQ.ochre)],
  [/^knowledge-talisman-rika$/, 'knowledgeTalisman', pal(NQ.ice, NQ.navy)],
  [/^knowledge-talisman-shakai$/, 'knowledgeTalisman', pal(NQ.lavender, NQ.indigo)],
  [/^knowledge-talisman-seikatsu$/, 'knowledgeTalisman', pal(NQ.sprout, NQ.forest)],
  [/^knowledge-talisman-eigo$/, 'knowledgeTalisman', pal(NQ.skinLight, NQ.berry)],
  [/^musubi-dama$/, 'knowledgeTalisman', pal(NQ.cream, NQ.brick)],
  [/^kizuna-musubi-dama$/, 'knowledgeTalisman', pal(NQ.ice, NQ.indigo)],
  [/^kiwami-musubi-dama$/, 'knowledgeTalisman', pal(NQ.lavender, NQ.gold)],
  // しんかの どうぐ（ほかの きまりに たまたま当たらないよう いちばん先に：比内地鶏の「hina」・なりごまの しる「ushi」など）
  [/hinaijidori|dashi$/, 'soupBowl', pal(NQ.cream, NQ.brick, NQ.amber)],
  [/narigoma|shirushi/, 'koma', pal(NQ.sand)],
  [/-no-hana$/, 'herb', pal(NQ.white, NQ.blush)],
  [/-no-futa$/, 'lacquer', pal(NQ.red, NQ.gold, NQ.bark)],
  [/-no-fude$/, 'brush', pal(NQ.tan, NQ.red)],
  [/goya-no-tane$/, 'cluster', pal(NQ.tan, NQ.leaf)],
  [/tengu-no-hane/, 'feather', pal(NQ.night, NQ.ink, NQ.slate)],
  [/cochin-no-hane/, 'herb', pal(NQ.sand, NQ.tan)],
  [
    /-no-hane$/,
    'feather',
    (id) =>
      /toki/.test(id)
        ? pal(NQ.blush, NQ.berry, NQ.white)
        : /umineko|shiratori/.test(id)
          ? pal(NQ.white, NQ.cloud, NQ.gold)
          : pal(NQ.brown, NQ.bark, NQ.cream),
  ],
  [/mango-no-ami$/, 'fruit', pal(NQ.vermilion, NQ.white)],
  [/yu-no-hana$/, 'shard', pal(NQ.cream, NQ.yellow)],
  [/ayu$/, 'fish', pal(NQ.teal, NQ.silver)],
  [/hisui-no-genseki$/, 'stone', pal(NQ.leaf, NQ.green, NQ.white)],
  [/hamanasu/, 'herb', pal(NQ.blush, NQ.berry)],
  [/akamatsu-no-maki$/, 'log', pal(NQ.brick, NQ.tan)],
  // 地名に たまたま 魚・牛の文字が入る どうぐ（淡路の「aji」・八代の「ushi」など）を 先に きめる
  [/ajiishi/, 'ore', pal(NQ.silver, NQ.slate)],
  [/igusa/, 'rush', pal(NQ.leaf, NQ.sand)],
  [/senko/, 'rush', pal(NQ.forest, NQ.gold)],
  // 料理（めん・どんぶり は くだもの・魚より先に。「せんべい汁」「たこ焼き」なども）
  [/senbeijiru|imoni/, 'soupBowl', pal(NQ.beige, NQ.brick, NQ.amber)],
  [/houtou/, 'noodle', pal(NQ.cream, NQ.bark, NQ.amber)],
  [/wanko/, 'noodle', pal(NQ.tan, NQ.red, NQ.brown)],
  [/soba/, 'noodle', pal(NQ.tan, NQ.brick, NQ.brown)],
  [/udon/, 'noodle', pal(NQ.cream, NQ.navy, NQ.sand)],
  [/ramen/, 'noodle', pal(NQ.yellow, NQ.cloud, NQ.amber)],
  [/reimen/, 'noodle', pal(NQ.cloud, NQ.silver, NQ.brick)],
  [/somen/, 'noodle', pal(NQ.white, NQ.sky, NQ.ice)],
  [/takoyaki/, 'plateBalls', pal(NQ.amber, NQ.brown, NQ.leaf)],
  [/okonomiyaki/, 'plateDisc', pal(NQ.amber, NQ.brown, NQ.cream)],
  [/gyoza/, 'gyoza', pal(NQ.sand, NQ.amber)],
  [/jakoten/, 'plateDisc', pal(NQ.tan, NQ.brown, NQ.sand)],
  [/chicken|tebasaki/, 'drumstick', pal(NQ.amber, NQ.white)],
  [/kiritanpo/, 'tanpo', pal(NQ.beige, NQ.amber)],
  [/manju/, 'skewer', pal(NQ.amber, NQ.brown)],
  [
    /zushi/,
    'sushi',
    (id) =>
      /kakinoha/.test(id)
        ? pal(NQ.green, NQ.lime)
        : /funa/.test(id)
          ? pal(NQ.apricot, NQ.cream)
          : pal(NQ.blush, NQ.white),
  ],
  [/okome/, 'riceBowl', pal(NQ.white, NQ.navy)],
  // 肉・牛乳
  [/gyunyu/, 'milk', pal(NQ.sky)],
  [/gyutan/, 'tongue', pal(NQ.blush, NQ.berry)],
  [/kurobuta/, 'steak', pal(NQ.blush, NQ.white, NQ.cream)],
  // ことばの おわりの「gyu / ushi」だけ（yatsUSHIro の い草が 牛肉に なっていた）
  [/(gyu|ushi)(-|$)/, 'steak', pal(NQ.red, NQ.white, NQ.cream)],
  // 海のもの
  [/maguro/, 'fish', pal(NQ.navy, NQ.silver)],
  [/katsuo/, 'fish', pal(NQ.blue, NQ.cloud)],
  [/buri/, 'fish', pal(NQ.azure, NQ.cloud)],
  // 「あじ」だけの ことば（awAJIの たまねぎ・wAJIma塗・sakurAJIma大根が 魚に なっていた）
  [/(^|-)aji$/, 'fish', pal(NQ.teal, NQ.silver)],
  [/zake/, 'fish', pal(NQ.apricot, NQ.cream)],
  [/fugu/, 'fugu', pal(NQ.ochre, NQ.white)],
  [/unagi/, 'eel', pal(NQ.amber)],
  [/shirasu/, 'smallfish', pal(NQ.cloud)],
  [/gani|zuwai/, 'crab', pal(NQ.vermilion)],
  [/ebi/, 'shrimp', (id) => (/ise/.test(id) ? pal(NQ.red, NQ.brick) : pal(NQ.vermilion, NQ.orange))],
  [
    /-kaki$|iwagaki|hotate|shijimi|hamaguri/,
    'shell',
    (id) =>
      /hotate/.test(id)
        ? pal(NQ.sand, NQ.white)
        : /shijimi/.test(id)
          ? pal(NQ.slate, NQ.gray)
          : /hamaguri/.test(id)
            ? pal(NQ.beige, NQ.tan)
            : pal(NQ.silver, NQ.cloud),
  ],
  [/-tako$/, 'octopus', pal(NQ.berry)],
  // 「いか」だけの ことば（suIKA が いかに なっていた）
  [/(^|-)ika$|hotaruika/, 'squid', (id) => (/hotaru/.test(id) ? pal(NQ.sky) : pal(NQ.cloud))],
  [/wakame|konbu/, 'seaweed', pal(NQ.green)],
  [/nori$/, 'nori', pal(NQ.forest, NQ.paper, NQ.teal)],
  // くだもの
  [/ringo/, 'fruit', pal(NQ.red)],
  [/momo|hakuto/, 'peach', pal(NQ.blush, NQ.berry)],
  [/nijisseiki/, 'fruit', pal(NQ.lime)],
  [/nashi/, 'fruit', pal(NQ.sand)],
  [/gaki/, 'fruit', pal(NQ.orange)],
  [/biwa/, 'fruit', pal(NQ.apricot)],
  [/mango/, 'fruit', pal(NQ.vermilion)],
  [/mikan/, 'citrus', pal(NQ.orange)],
  [/hyuganatsu|lemon/, 'citrus', pal(NQ.yellow)],
  [/yuzu/, 'citrus', pal(NQ.gold)],
  [/sudachi|kabosu/, 'citrus', pal(NQ.leaf)],
  [/pineapple/, 'pine', pal(NQ.gold)],
  [/muscat/, 'grape', pal(NQ.lime)],
  [/budo/, 'grape', pal(NQ.violet)],
  [/sakuranbo/, 'cherry', pal(NQ.red)],
  [/ichigo/, 'strawberry', pal(NQ.red)],
  [/melon/, 'melon', pal(NQ.lime, NQ.sprout)],
  [/suika/, 'watermelon', pal(NQ.green, NQ.forest)],
  [/-ume$/, 'fruit', pal(NQ.berry)],
  [/olive/, 'olive', pal(NQ.leaf)],
  // やさい
  [/daikon|udo$/, 'root', pal(NQ.white)],
  [/renkon/, 'lotus', pal(NQ.beige, NQ.tan)],
  [/satsumaimo|naruto-kintoki/, 'tuber', pal(NQ.berry, NQ.cream)],
  [/hoshiimo/, 'strips', pal(NQ.orange)],
  [/kanpyo/, 'strips', pal(NQ.beige)],
  [/jagaimo/, 'potato', pal(NQ.sand, NQ.brown)],
  [/tamanegi/, 'onion', pal(NQ.apricot, NQ.cream)],
  [/kyabetsu|retasu|nozawana/, 'leafy', pal(NQ.lime, NQ.sprout)],
  [/negi/, 'negi', pal(NQ.white, NQ.leaf)],
  [/nasu/, 'longveg', pal(NQ.indigo, NQ.green)],
  [/manganji|goya/, 'longveg', pal(NQ.leaf, NQ.green)],
  [/rakkyo/, 'cluster', pal(NQ.white, NQ.leaf)],
  [/shiitake/, 'mushroom', pal(NQ.brown, NQ.beige)],
  [/wasabi/, 'wasabi', pal(NQ.lime)],
  [/konnyaku/, 'block', pal(NQ.gray, NQ.silver, NQ.slate)],
  // お茶・おかし・まめ・ちょうみりょう
  [/cha$/, 'tea', pal(NQ.leaf, NQ.beige)],
  [/castella/, 'castella', pal(NQ.yellow, NQ.brown)],
  [/karukan/, 'block', pal(NQ.white, NQ.paper, NQ.cloud)],
  [/senbei/, 'cracker', pal(NQ.amber, NQ.forest)],
  [/zunda/, 'mochi', pal(NQ.lime, NQ.green)],
  [/kamaboko|sasakama/, 'kamaboko', pal(NQ.blush)],
  [/kuromame/, 'beans', pal(NQ.bark, NQ.white)],
  [/natto/, 'beans', pal(NQ.amber, NQ.cream)],
  [/dadachamame/, 'pod', pal(NQ.leaf, NQ.lime)],
  [/rakkasei/, 'peanut', pal(NQ.sand)],
  [/shoyu/, 'bottle', pal(NQ.bark, NQ.paper, NQ.red)],
  [/miso/, 'jar', pal(NQ.amber, NQ.brown, NQ.cream)],
  [/-shio$/, 'salt', pal(NQ.navy)],
  // 工芸品
  [/yaki$/, 'pot', (id) => POTTERY[id] ?? pal(NQ.tan, NQ.brown, NQ.beige)],
  [/washi/, 'paper', pal(NQ.paper, NQ.cloud, NQ.red)],
  [/nuri|shikki/, 'lacquer', (id) => LACQUER[id] ?? pal(NQ.red, NQ.gold, NQ.bark)],
  [/kiriko/, 'glass', pal(NQ.azure, NQ.ice)],
  [/glass/, 'glass', pal(NQ.aqua, NQ.mint)],
  [/shibori|aizome/, 'cloth', pal(NQ.indigo, NQ.white, NQ.navy)],
  [/chirimen/, 'cloth', pal(NQ.blush, NQ.cream, NQ.berry)],
  [/bingata/, 'cloth', pal(NQ.yellow, NQ.red, NQ.azure)],
  [/denim/, 'cloth', pal(NQ.denim, NQ.orange, NQ.navy)],
  [/jofu|chijimi/, 'stripes', pal(NQ.ice, NQ.sky)],
  [/towel/, 'stripes', pal(NQ.white, NQ.sky)],
  [/tekki/, 'kettle', pal(NQ.night, NQ.slate)],
  [/doki$/, 'pot', pal(NQ.amber, NQ.brown, NQ.gold)],
  [/tsubame-sanjo/, 'scissors', pal(NQ.red)],
  [/kinpaku/, 'goldleaf', pal(NQ.gold)],
  [/kokeshi/, 'kokeshi', pal(NQ.red, NQ.gold)],
  [/hina/, 'hina', pal(NQ.red, NQ.gold, NQ.azure)],
  [/daruma/, 'daruma', pal(NQ.red, NQ.gold)],
  [/koboshi/, 'daruma', pal(NQ.vermilion, NQ.gold)],
  [/akabeko/, 'cow', pal(NQ.red, NQ.white)],
  [/guma/, 'bear', pal(NQ.brown, NQ.sky)],
  [/uchiwa/, 'fan', (id) => (/marugame/.test(id) ? pal(NQ.azure, NQ.cloud) : pal(NQ.blush, NQ.paper))],
  [/fude/, 'brush', pal(NQ.tan, NQ.bark)],
  [/zumi/, 'inkstick', pal(NQ.night, NQ.gold)],
  [/suzuri/, 'inkstone', pal(NQ.slate, NQ.night)],
  [/soroban/, 'abacus', pal(NQ.brown)],
  [/koma$/, 'koma', pal(NQ.sand)],
  [/chasen/, 'whisk', pal(NQ.sand, NQ.cream)],
  [/binchotan/, 'charcoal', pal(NQ.night, NQ.silver)],
  [/senko/, 'incense', pal(NQ.green, NQ.gold)],
  [/shinju/, 'pearl', pal(NQ.silver, NQ.ice)],
  [/megane/, 'glasses', pal(NQ.navy, NQ.ice)],
  [/ajiishi/, 'stone', pal(NQ.silver, NQ.slate)],
  [/daikyu/, 'bow', pal(NQ.brown, NQ.cloud)],
  [/magewappa/, 'woodbox', pal(NQ.sand, NQ.brown)],
  [/yosegi/, 'mosaic', pal(NQ.tan)],
  [/igusa/, 'rush', pal(NQ.lime, NQ.red)],
  [/chokoku/, 'carving', pal(NQ.sand, NQ.brown)],
  // そざい・どうぐ（青森の むかしからの どうぐ・しんかの どうぐ など）
  [/nebuta-no-akari/, 'lantern', pal(NQ.vermilion, NQ.cream)],
  [/magatama/, 'necklace', pal(NQ.tan, NQ.leaf)],
  [/kubikazari/, 'necklace', pal(NQ.red, NQ.gold)],
  [/-ita$/, 'log', pal(NQ.sand, NQ.beige)],
  [/kine$/, 'log', pal(NQ.brown, NQ.tan)],
  [/ito$/, 'rush', pal(NQ.cloud, NQ.azure)],
  [/kazaguruma/, 'fan', pal(NQ.red, NQ.yellow)],
  [/shizuku/, 'shard', pal(NQ.sky, NQ.ice)],
  [/kyuri/, 'longveg', pal(NQ.green, NQ.lime)],
  [/sasa/, 'herb', pal(NQ.green, NQ.leaf)],
  [/benibana/, 'herb', pal(NQ.orange, NQ.red)],
  [/otama/, 'brush', pal(NQ.silver, NQ.slate)],
  [/tane$/, 'cluster', pal(NQ.tan, NQ.leaf)],
  [/hata$/, 'cloth', pal(NQ.white, NQ.red, NQ.red)],
  [/tetsu$/, 'ore', pal(NQ.slate, NQ.silver)],
  [/hiba-zai/, 'log', pal(NQ.tan, NQ.sand)],
  [/doki-kakera/, 'shard', pal(NQ.tan, NQ.brown)],
  [/mizu-no-kakera/, 'shard', pal(NQ.sky, NQ.ice)],
  [/yakusugi-no-kakera/, 'log', pal(NQ.brown, NQ.tan)],
  [/ryu-no-uroko/, 'shard', pal(NQ.teal, NQ.aqua)],
  [/sakura-no-hanabira/, 'herb', pal(NQ.blush, NQ.white)],
  [/-jo-no-kawara/, 'block', pal(NQ.slate, NQ.silver)],
  [/-no-koke$/, 'herb', pal(NQ.green, NQ.lime)],
  [/ashitaba/, 'herb', pal(NQ.leaf, NQ.lime)],
  [/tatsuko-no-uroko/, 'shard', pal(NQ.gold, NQ.teal)],
  [/kogane-no-inaho/, 'herb', pal(NQ.gold, NQ.ochre)],
  [/chokaisan-no-iwa/, 'stone', pal(NQ.slate, NQ.gray, NQ.white)],
  [/sugi-no-eda/, 'herb', pal(NQ.green, NQ.forest)],
  [/sugegasa/, 'rush', pal(NQ.sand, NQ.tan)],
  [/keyaki-no-ha$/, 'herb', pal(NQ.leaf, NQ.green)],
  [/hoshikusa/, 'rush', pal(NQ.sand, NQ.ochre)],
  [/-no-yuki$/, 'pearl', pal(NQ.white, NQ.ice)],
  [/shiroishi/, 'stone', pal(NQ.white, NQ.cloud)],
  [/dokutsu-no-kakera/, 'shard', pal(NQ.azure, NQ.sky)],
  [/undama/, 'pearl', pal(NQ.tan, NQ.brown)],
  [/-no-renzu$/, 'pearl', pal(NQ.ice, NQ.sky)],
  [/kaya-no-taba/, 'rush', pal(NQ.sand, NQ.tan)],
  [/same-no-ha$/, 'fang', pal(NQ.white, NQ.cloud)],
  [/-no-momiji$/, 'herb', pal(NQ.red, NQ.vermilion)],
  [/fujin-no-fukuro$/, 'jar', pal(NQ.cloud, NQ.silver, NQ.leaf)],
  [/matsubokkuri/, 'pine', pal(NQ.brown, NQ.tan)],
  [/kiba/, 'fang', pal(NQ.paper)],
];

/** 種類ごとの かたち（どのきまりにも当てはまらない どうぐ） */
function byKind(item: GridItem): [ItemShape, Pal] {
  switch (item.kind) {
    case 'key':
      return ['amulet', pal(NQ.red, NQ.gold)];
    case 'consumable':
      return ['herb', pal(NQ.leaf, NQ.lime)];
    case 'material':
      return ['shard', pal(NQ.tan, NQ.brown)];
  }
}

/** そのどうぐの かたち と 色（fallback = どのきまりにも当てはまらず、種類の かたち） */
export function itemIconDesign(item: GridItem): {
  shape: ItemShape;
  pal: Pal;
  fallback: boolean;
} {
  if (item.kind === 'key') {
    const [shape, p] = byKind(item);
    return { shape, pal: p, fallback: false };
  }
  // 県の名前を のぞいた部分だけで くらべる（fuk「ushi」ma・tok「ushi」ma が 牛（ushi）に 当たらないように）
  const short = item.id.slice(item.id.indexOf('-') + 1);
  for (const [re, shape, p] of RULES)
    if (re.test(short)) return { shape, pal: typeof p === 'function' ? p(short) : p, fallback: false };
  const [shape, p] = byKind(item);
  return { shape, pal: p, fallback: true };
}

/** 旧素材の配色・輪郭監査専用。ゲームには itemIllustration を使う。 */
export function itemIconGrid(item: GridItem): Grid {
  const { shape, pal: p } = itemIconDesign(item);
  return renderItemGrid(shape, p);
}

const urls = new Map<string, string>();

// Keep the snapshot only in this page's memory. Never read a separate 2D asset for gear.
export function itemIconUrl({ id, kind }: Pick<Item, 'id' | 'kind'>): string {
  const hit = urls.get(id);
  if (hit) return hit;
  let url: string;
  if (hasItemGrid(kind)) {
    const { shape, pal } = itemIconDesign({ id, kind });
    url = itemIllustration(id, shape, pal);
  } else {
    url = gearPortraitUrl(kind, id);
  }
  if (url) urls.set(id, url);
  return url;
}
