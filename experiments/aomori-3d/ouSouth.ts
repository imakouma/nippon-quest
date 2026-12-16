import { Model } from './model';
import { coast } from './coast';
import { harbour } from './harbour';
import { heritage } from './heritage';
import { peaks } from './peaks';
import { waterside } from './waterside';
import { exhibit } from './exhibits';
import { civic, hall, horseman } from './ouSouthSites';
import { nature, park, symbol } from './ouSouthLand';

// Each group is an explicit list of field markers. Sharing an architectural
// type never makes an unrecognised station or place appear in another area.
const sites = new Map<string, () => Model | undefined>();
function register(make: () => Model | undefined, ...ids: string[]) {
  for (const id of ids) sites.set(id, make);
}
register(horseman, 'miyagi-date-statue');
register(() => hall('zuihoden'), 'miyagi-zuihoden');
register(() => hall('kaisan'), 'yamagata-yamadera-kaisan');
register(() => hall('godai'), 'yamagata-yamadera-godai');
register(() => hall('pagoda'), 'miyagi-jogi-pagoda', 'yamagata-haguro-pagoda');
register(() => hall('castle'), 'fukushima-tsurugajo');
register(() => hall('church'), 'fukushima-anna');
register(
  () => hall('inn'),
  'yamagata-ginzan-notoya',
  'yamagata-ginzan-street',
  'fukushima-dake',
  'fukushima-tsuchiyu',
  'fukushima-atami',
);
register(() => civic('clock'), 'yamagata-yamagata-bunshokan');
register(() => civic('octagon'), 'yamagata-saiseikan');
register(
  () => civic('school'),
  'miyagi-tome-school',
  'miyagi-tome-police',
  'yamagata-hijiori-post',
  'yamagata-nagai-bunkyo',
  'fukushima-kaiseikan',
);
register(
  () => civic('museum'),
  'miyagi-sendai-museum',
  'miyagi-kesennuma-ship',
  'miyagi-ukimido',
  'fukushima-namie-roadside',
  'fukushima-futaba-museum',
);
register(() => civic('glass'), 'miyagi-mediatheque', 'fukushima-lalamew');
register(() => civic('station'), 'miyagi-onagawa-station');
register(() => civic('aquarium'), 'yamagata-kamo', 'fukushima-aquamarine', 'fukushima-hawaiians');
register(
  () => park('avenue'),
  'miyagi-jozenji',
  'fukushima-shirakawa-seki',
  'fukushima-nakoso',
  'yamagata-sosho-park',
);
register(() => park('hill'), 'fukushima-hanamiyama', 'miyagi-funaoka');
register(() => park('cherry'), 'yamagata-kubozakura', 'fukushima-miharutaki');
register(() => park('cedar'), 'yamagata-kosugi-cedar');
register(() => park('pine'), 'yamagata-haguro-sugi');
register(() => park('snow'), 'miyagi-zao-juhyo', 'yamagata-zao-juhyo-y', 'miyagi-sumikawa');
register(() => park('garden'), 'yamagata-higashizawa', 'yamagata-kawanishi-dahlia');
register(() => park('field'), 'yamagata-nagai-kodai', 'yamagata-maemori');
register(() => park('sport'), 'fukushima-jvillage');
register(
  () => park('sakura'),
  'miyagi-hiyoriyama',
  'miyagi-hitome',
  'yamagata-tendo-park',
  'yamagata-eboshiyama',
  'fukushima-kaiseizan',
);
register(() => nature('crater'), 'miyagi-zao-okama', 'yamagata-zao-okama-y');
register(() => nature('azuma'), 'fukushima-azuma');
register(() => nature('islands'), 'miyagi-matsushima-islets', 'fukushima-matsukawaura');
register(() => nature('marsh'), 'fukushima-jododaira');
register(() => nature('wetland'), 'fukushima-oze');
register(
  () => nature('lotus'),
  'miyagi-uchinuma',
  'miyagi-kabukuri',
  'miyagi-izunuma',
  'fukushima-shiramizu-pond',
);
register(() => nature('sunken'), 'yamagata-shirakawa');
register(
  () => nature('cave'),
  'miyagi-hosokura',
  'fukushima-abukuma-cave',
  'fukushima-irimizu',
  'fukushima-iwaki-coal',
);
register(() => nature('dam'), 'miyagi-shichikashuku-dam', 'yamagata-hijiori-dam', 'yamagata-kijiyama');
register(() => nature('geyser'), 'miyagi-oniko');
register(() => nature('pillar'), 'miyagi-ogama');
register(() => nature('cliffs'), 'miyagi-osezaki', 'fukushima-hetsuri', 'yamagata-yonezawa-shiro');
register(() => symbol('windmill'), 'miyagi-naganuma');
register(() => symbol('tower'), 'miyagi-kakuda', 'fukushima-marinetower');
register(() => symbol('flag'), 'fukushima-somanomaoi');
register(() => symbol('torch'), 'fukushima-sukagawa-torch');
register(() => symbol('daruma'), 'fukushima-shirakawa-daruma');
register(() => symbol('memorial'), 'fukushima-shioya-monument', 'miyagi-onagawa-brick');
register(() => symbol('dome'), 'miyagi-mangattan');
register(() => symbol('sazaedo'), 'fukushima-sazaedo');

function traditional(source: string, ...ids: string[]) {
  register(
    () => {
      const model = heritage('aomori-' + source);
      return model instanceof Model ? model : undefined;
    },
    ...ids,
  );
}
traditional('hirosaki-keep', 'miyagi-shiroishi-castle', 'yamagata-kaminoyama', 'fukushima-komine');
traditional(
  'ote-mon',
  'yamagata-kajo-higashi',
  'fukushima-nihonmatsu',
  'fukushima-komine-gate',
  'fukushima-nisshinkan',
  'yamagata-matsuyama',
);
traditional('iwaki-romon', 'miyagi-shiogama', 'miyagi-tagajo');
traditional('osorezan-gate', 'yamagata-honma');
traditional(
  'fujita-villa',
  'miyagi-shiroishi-buki',
  'miyagi-yubikan',
  'yamagata-harusame',
  'yamagata-uesugi-house',
  'yamagata-heishindo',
  'fukushima-iizaka-horikiri',
);
traditional('seibien', 'miyagi-sairi', 'yamagata-chidokan', 'fukushima-tajima');
traditional(
  'kuroishi-komise',
  'miyagi-murata',
  'miyagi-ogatsu',
  'miyagi-sansan',
  'yamagata-sankyo',
  'yamagata-kaneyama-kura',
  'yamagata-toko-kura',
  'fukushima-kitakata-kura',
);
traditional(
  'shayokan',
  'yamagata-ariji-house',
  'yamagata-abumi',
  'fukushima-ouchijuku',
  'fukushima-ouchi-honjin',
  'fukushima-maezawa',
  'fukushima-yunokami',
);
traditional(
  'kabushima',
  'miyagi-koganeyama',
  'yamagata-uesugi-shrine',
  'yamagata-zenpoji',
  'fukushima-soma-jinja',
  'fukushima-odaka-jinja',
);
traditional(
  'kushihiki',
  'miyagi-zuiganji',
  'miyagi-toyoma-nogaku',
  'yamagata-yamadera-konpon',
  'yamagata-kameoka',
  'yamagata-kumano-taisha',
  'fukushima-nagato',
  'fukushima-hinoemata',
);
traditional('benten-shrine', 'miyagi-godaido', 'miyagi-tashiro', 'fukushima-shiramizu');
traditional('takayama-inari', 'yamagata-yudono', 'fukushima-nanko-jinja');
traditional('osore-hot-shed', 'miyagi-toogatta', 'yamagata-hijiori-kaminoyu', 'fukushima-iizaka-sabako');
register(() => exhibit('aomori-tsugaru-jumbo-kokeshi'), 'miyagi-kokeshi-museum', 'miyagi-zaokokeshi');
register(() => coast('aomori-tappi-light'), 'yamagata-hiyoriyama-light', 'fukushima-osuzaki');
register(() => coast('aomori-shiriyazaki'), 'fukushima-shioya-light');
register(() => coast('aomori-route339-stairs'), 'fukushima-iimoriyama');
register(
  () => coast('aomori-tsuru-bridge'),
  'miyagi-yamabiko',
  'miyagi-nakabashi',
  'miyagi-ofukazawa',
  'yamagata-kaneyama-megane',
  'fukushima-shimo-bridge',
);
register(
  () => coast('aomori-osore-taikobashi'),
  'miyagi-fukuura',
  'yamagata-hijiori-bridge',
  'fukushima-ayu-bridge',
);
register(() => harbour('aomori-bay-bridge'), 'miyagi-osima-bridge', 'fukushima-matsukawa-bridge');
register(
  () => harbour('aomori-towada-cruise'),
  'miyagi-matsushima-boat',
  'yamagata-basholine',
  'yamagata-sengokubune',
);
register(() => peaks('aomori-hakkoda'), 'miyagi-kurikoma-m', 'fukushima-adatarayama', 'fukushima-bandai');
register(
  () => peaks('aomori-iwaki'),
  'miyagi-kinkasan',
  'miyagi-yakurai',
  'yamagata-chokai-y',
  'fukushima-karosan',
);
register(() => peaks('aomori-choshi-falls'), 'miyagi-nametsu', 'miyagi-akiu-falls');
register(() => peaks('aomori-kumoi-falls'), 'yamagata-ginzan-falls', 'yamagata-tamasudare');
register(
  () => waterside('aomori-aoike'),
  'yamagata-salmon-pond',
  'fukushima-goshiki-benten',
  'fukushima-o-yakuen',
);
register(
  () => waterside('aomori-ashinoko'),
  'yamagata-mamurogawa-pond',
  'yamagata-shinjo-park',
  'yamagata-yonezawa-moat',
  'fukushima-tanagura',
  'fukushima-nanko',
  'fukushima-yabuki',
);
register(
  () => waterside('aomori-towada-lake'),
  'fukushima-inawashiro-a',
  'fukushima-inawashiro-k',
  'fukushima-hatori-lake',
  'fukushima-tagokura',
);
register(
  () => waterside('aomori-oirase-stream'),
  'miyagi-rairaikyo',
  'miyagi-naruko-gorge',
  'yamagata-mogami-gorge',
  'fukushima-yamatsuri',
);
register(() => waterside('aomori-nenokuchi'), 'yamagata-kaneyama-ozeki', 'fukushima-asaka');

export function ouSouthModel(id: string): Model | undefined {
  return sites.get(id)?.();
}
