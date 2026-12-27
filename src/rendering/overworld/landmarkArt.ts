import { createRng } from '../../core/rng';
import { NQ as c, type NqColor } from '../palette';

// Keep the IDs, dimensions and labels separate from the retired bitmap artwork.
export function landmarkShape(label: string) {
  const name = label.replace(/（[^）]*）|\[[^\]]*\]/gu, '');
  if (/赤(?:レンガ|れんが|煉瓦)|煉瓦(?:倉庫|蔵)/.test(name)) return 'brickHall';
  if (/ワ・ラッセ/.test(name)) return 'nebutaHall';
  if (/アスパム/.test(name)) return 'pyramid';
  if (/掘立柱/.test(name)) return 'pillars';
  if (/鳴門の渦潮/.test(name)) return 'whirlpool';
  if (/海上アルプス|通天橋|ハートロック|ローソク島|岩礁|岩場|岩峰|磯$|岩$|柱状節理/.test(name))
    return 'rocks';
  if (/遊覧船|クルーズ船|観光船|連絡船|復元船|ガリンコ号|フェリー$|日本丸$|帆船|[舟船艦]$/.test(name))
    return 'ship';
  if (/灯台|灯標|常夜燈/.test(name)) return 'light';
  if (/橋(?:$| )|ブリッジ|海中道路|大橋|橋梁|鉄橋|吊橋/.test(name)) return 'bridge';
  if (/鳥居/.test(name)) return 'torii';
  if (/[山楼総御]門|仁王門|門$|守礼門/.test(name)) return 'gate';
  if (/重塔|多宝塔/.test(name)) return 'pagoda';
  if (/天守|櫓$|城$|グスク/.test(name)) return 'castle';
  if (/新幹線|列車|機関車|電車|車両|客車|トロッコ|モノレール|ケーブルカー|ゴンドラ|市電/.test(name))
    return 'train';
  if (/駅舎|駅$|駅 ホーム|停車場/.test(name)) return 'station';
  if (/風車/.test(name)) return 'windmill';
  if (/観覧車|水車/.test(name)) return 'wheel';
  if (/展望台$|タワー|塔$|スカイツリー|通天閣|TOWER/i.test(name)) return 'tower';
  if (/マグロ|まぐろ/.test(name)) return 'tuna';
  if (/土偶|こけし/.test(name)) return 'doll';
  if (/仏像|大仏|地蔵|モニュメント|観音像|像$|石碑|記念碑|標柱/.test(name)) return 'statue';
  if (/教会|聖堂|天主堂/.test(name)) return 'church';
  if (/山車|ねぷた|ねぶた|曳山|竿燈|御輿|屋台|烏帽子/.test(name)) return 'festival';
  if (/神社|本殿|大社|八幡宮|天満宮|神宮|拝殿|本宮|大明神|社殿|稲荷/.test(name)) return 'shrine';
  if (/寺|本堂|金堂|御堂|観音堂|仏堂|御殿|奉行所/.test(name)) return 'temple';
  if (/町並|街並|通り$|家並|商店街|街道$|宿場|屋街/.test(name)) return 'street';
  if (/石垣|砲台|城跡|ダム|堰堤/.test(name)) return 'wall';
  if (
    /酒蔵|醸造|商家|屋敷|蔵|町家|小屋|旅館|古民家|旧宅|邸|住宅|民家|武家|合掌|酒造|商店|旧.*家|本陣|主屋/.test(
      name,
    )
  )
    return 'house';
  if (
    /館|ミュージアム|球場|ホール|空港|学校|センター|庁舎|駅|ターミナル|展示|ドーム|ビル|ホテル|スタジアム|美術|MUSEUM/i.test(
      name,
    )
  )
    return 'hall';
  if (/滝|瀑布/.test(name)) return 'falls';
  if (/階段|石段|坂道/.test(name)) return 'steps';
  if (/温泉|地獄|足湯|湯$|湯畑|芦湯/.test(name)) return 'spa';
  if (/海岸|海水浴場|砂浜|海峡|岬$|浜$/.test(name)) return 'coast';
  if (/公園|庭園|畑|農園|果樹|花|庭|森|林|牧場|杉|さくら|桜|松$|並木|梅$|園$|田$/.test(name)) return 'garden';
  if (/湖|池|沼|湾|浜|渓流|湧水|河口|水路|運河|湿原|渚|川$|渓谷|河畔|港$/.test(name)) return 'water';
  if (/岩|洞|峠|崖|岬|礁|島|峡|高原|山|岳|峰|溶岩|丘陵|ヶ原/.test(name)) return 'mountain';
  return 'house';
}

/** Work in a 32-unit drawing grid, snapping edges before painting at final resolution.
 * Leave room for one pixel of ink, independent of the marker's actual dimensions. */
export function landmarkPixels(id: string, label: string, w: number, h: number) {
  const shape = landmarkShape(label);
  const rng = createRng(id);
  const pixels = new Array<NqColor | undefined>(w * h).fill(undefined);
  const edge = (n: number, size: number) =>
    Math.max(1, Math.min(size - 1, 1 + Math.round(((size - 2) * n) / 32)));
  const rect = (x: number, y: number, width: number, height: number, color: NqColor) => {
    const left = edge(x, w),
      right = edge(x + width, w),
      bottom = edge(y + height, h);
    for (let row = edge(y, h); row < bottom; row++) pixels.fill(color, row * w + left, row * w + right);
  };
  const oval = (x: number, y: number, rx: number, ry: number, color: NqColor) => {
    for (let i = -ry; i < ry; i++) {
      const half = Math.round(rx * Math.sqrt(1 - ((i + 0.5) / ry) ** 2));
      rect(x - half, y + i, half * 2, 1, color);
    }
  };
  const doorway = (x: number, y: number) => {
    rect(x - 3, y, 6, 7, c.bark);
    rect(x - 2, y + 1, 4, 6, c.night);
    rect(x - 3, y + 6, 6, 1, c.silver);
  };
  const windows = (x: number, y: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const col = x + i * 4;
      rect(col, y, 3, 4, c.night);
      rect(col, y, 2, 3, c.teal);
      rect(col, y, 2, 1, c.ice);
    }
  };
  const tree = (x: number, y: number, light: NqColor) => {
    rect(x - 1, y, 2, 9, c.brown);
    oval(x, y, 5, 6, c.forest);
    oval(x - 1, y - 2, 4, 5, light);
    rect(x - 3, y - 5, 3, 2, c.sprout);
  };
  const stone = () => {
    rect(2, 28, 28, 4, c.slate);
    for (let i = 2; i < 29; i += 5) rect(i, 28, 4, 2, c.silver);
  };
  const roof = (x: number, y: number, width: number, height: number, color: NqColor) => {
    for (let i = 0; i < height; i++) {
      const inset = Math.round(((height - i - 1) * width) / (height * 3));
      rect(x + inset, y + i, width - inset * 2, 1, color);
      if (i > 0) rect(x + width - inset - i / 2 - 1, y + i, i / 2 + 1, 1, c.night);
    }
    rect(x, y + height - 1, width, 2, c.ink);
    rect(x + width / 4, y, width / 2, 1, c.cloud);
    for (let i = 4; i < width - 2; i += 4) rect(x + i, y + height - 1, 2, 1, c.silver);
  };
  const wave = () => {
    oval(16, 27, 16, 5, c.blue);
    oval(16, 26, 15, 4, c.azure);
    for (const x of [5, 14, 21]) rect(x, 25 + (x % 4), 5, 1, c.ice);
  };
  const trim = rng.pick([c.brick, c.teal, c.denim, c.brown]);
  switch (shape) {
    case 'pillars':
      for (const x of [3, 14, 25]) {
        rect(x, 0, 4, 32, c.bark);
        rect(x, 0, 2, 31, c.tan);
        rect(x, 0, 4, 1, c.beige);
      }
      for (const y of [4, 14, 24]) {
        rect(0, y, 32, 4, c.bark);
        rect(0, y, 32, 2, c.tan);
        for (const x of [4, 15, 26]) rect(x, y - 1, 2, 5, c.brown);
      }
      break;
    case 'brickHall': {
      const bank = id === 'iwate-bank';
      const warehouse = /倉庫|煉瓦蔵/.test(label);
      const entrance = bank ? 7 : 16;
      const eaves = warehouse ? 14 : 11;
      rect(1, eaves, 30, 30 - eaves, c.brick);
      for (let y = eaves + 1; y < 28; y += 3) {
        for (let x = 2 + (y % 2) * 2; x < 28; x += 5) rect(x, y, 3, 1, c.vermilion);
      }
      roof(0, warehouse ? 5 : 6, 32, warehouse ? 9 : 5, c.slate);
      if (bank) {
        // A round corner turret, with a narrow finial and a lit rim on its left.
        rect(2, 8, 10, 20, c.brick);
        oval(7, 9, 6, 6, c.night);
        oval(6, 9, 5, 6, c.slate);
        rect(3, 6, 1, 4, c.gray);
        rect(4, 5, 1, 2, c.silver);
        rect(6, 0, 2, 4, c.slate);
        rect(5, 3, 4, 1, c.silver);
        rect(1, 10, 12, 1, c.night);
        rect(2, 11, 10, 6, c.brick);
        rect(11, 12, 1, 16, c.bark);
      }
      rect(1, eaves, 30, 1, c.paper);
      rect(1, 19, 30, 1, c.paper);
      rect(1, 27, 30, 1, c.paper);
      for (const x of [4, 9, 14, 19, 24, 29]) {
        for (const y of [eaves + 2, 22]) {
          if (y === 22 && Math.abs(x - entrance) < 5) continue;
          if (warehouse && y === 22) continue;
          rect(x - 2, y, 3, warehouse ? 2 : 5, c.night);
          rect(x - 2, y, 2, warehouse ? 1 : 4, c.denim);
          rect(x - 2, y, 2, 1, c.ice);
          if (!warehouse) rect(x - 1, y - 1, 1, 1, c.paper);
        }
      }
      stone();
      oval(entrance, 25, 5, 4, c.paper);
      rect(entrance - 5, 25, 10, 5, c.paper);
      oval(entrance, 25, 3, 3, c.bark);
      doorway(entrance, 25);
      rect(entrance, 25, 1, 6, c.brown);
      break;
    }
    case 'nebutaHall':
      rect(0, 4, 32, 27, c.brick);
      rect(0, 8, 32, 20, c.bark);
      for (let x = 0; x < 32; x += 2) {
        const base = 31 - Math.round(6 * Math.sin(x / 9) ** 4);
        rect(x, 6, 1, base - 6, x < 24 ? c.red : c.brick);
        rect(x, 6, 1, 3, c.vermilion);
      }
      rect(1, 0, 30, 6, c.slate);
      rect(1, 0, 30, 2, c.silver);
      rect(8, 25, 16, 5, c.night);
      windows(10, 25, 3);
      rect(3, 30, 26, 2, c.gray);
      break;
    case 'pyramid':
      for (let y = 0; y < 31; y++) {
        const span = 1 + Math.floor(y / 2);
        rect(16 - span, y, span * 2, 1, c.cloud);
        rect(17, y, span - 1, 1, c.silver);
        if (y > 3 && y % 3 !== 0) rect(18 - span, y, 2 * span - 4, 1, y % 3 === 1 ? c.navy : c.teal);
      }
      rect(0, 30, 32, 2, c.slate);
      doorway(16, 25);
      break;
    case 'ship':
      rect(12, 2, 1, 16, c.slate);
      rect(13, 2, 5, 3, c.red);
      rect(21, 5, 4, 7, c.orange);
      rect(21, 4, 4, 2, c.ink);
      rect(7, 10, 19, 9, c.white);
      rect(3, 15, 25, 7, c.paper);
      windows(4, 16, 6);
      rect(8, 11, 7, 2, c.denim);
      for (let i = 0; i < 11; i++) {
        const inset = Math.floor((i * i) / 18);
        rect(
          inset,
          21 + i,
          32 - inset * 2,
          1,
          i > 7 ? c.navy : id === 'aomori-hakkodamaru' ? c.yellow : trim,
        );
      }
      for (let i = 4; i < 30; i += 4) rect(i, 23, 1, 2, c.night);
      break;
    case 'bridge': {
      const arch = /太鼓|木造|錦帯|鶴の舞/.test(label);
      const paint = arch ? c.red : id === 'aomori-bay-bridge' ? c.cloud : rng.pick([c.cloud, c.paper, c.red]);
      for (const x of [5, 24]) {
        rect(x - 1, 15, 4, 17, c.slate);
        rect(x - 1, 15, 2, 16, c.silver);
        if (!arch) rect(x, 0, 2, 21, paint);
      }
      for (let x = 0; x < 32; x++) {
        const y = arch ? 8 + Math.round(((x - 16) / 5) ** 2) : 20;
        if (!arch) {
          const d = Math.min(Math.abs(x - 6), Math.abs(x - 25));
          const top = 3 + Math.round(12 * Math.sin(d / 6));
          rect(x, top, 1, 2, paint);
          if (x % 3 === 0) rect(x, top, 1, y - top, c.gray);
        }
        rect(x, y, 1, 5, c.night);
        rect(x, y, 1, 3, paint);
        if (arch) {
          if (x % 4 === 0) rect(x, y - 5, 1, 5, c.brick);
          rect(x, y - 5, 1, 2, c.vermilion);
        }
      }
      break;
    }
    case 'light':
    case 'tower': {
      const lighthouse = shape === 'light';
      const body = lighthouse ? c.paper : /東京タワー/.test(label) ? c.vermilion : c.silver;
      rect(15, 0, 2, 8, c.slate);
      for (let y = 7; y < 31; y++) {
        const span = 3 + Math.floor((y - 5) ** 2 / 88);
        rect(16 - span, y, span * 2, 1, body);
        rect(16 + span / 2, y, span / 2, 1, lighthouse ? c.silver : c.gray);
        if (lighthouse && y % 7 === 0)
          rect(16 - span, y, 2 * span, 2, id === 'aomori-oma-lighthouse' ? c.ink : trim);
        if (!lighthouse && y > 16) rect(15 - (span - 4), y, (span - 3) * 2, 1, c.denim);
      }
      rect(9, 4, 14, 6, c.night);
      rect(10, 5, 12, 4, lighthouse ? c.gold : c.sky);
      for (let x = 11; x < 23; x += 4) rect(x, 5, 1, 4, c.paper);
      rect(7, 9, 18, 2, c.slate);
      rect(11, 2, 10, 2, lighthouse ? c.red : c.cloud);
      rect(4, 30, 24, 2, c.slate);
      break;
    }
    case 'torii':
      for (const x of [6, 22]) {
        rect(x, 4, 4, 28, c.brick);
        rect(x, 4, 2, 24, c.vermilion);
        rect(x - 1, 28, 6, 4, c.slate);
      }
      rect(0, 0, 32, 3, c.ink);
      rect(2, 3, 28, 3, c.red);
      rect(3, 3, 22, 1, c.apricot);
      rect(2, 10, 28, 3, c.brick);
      rect(2, 10, 28, 2, c.red);
      rect(14, 5, 4, 6, c.brown);
      rect(15, 6, 2, 4, c.gold);
      break;
    case 'train':
      rect(0, 30, 32, 2, c.brown);
      for (const x of [6, 25]) oval(x, 26, 4, 4, c.ink);
      rect(0, 5, 32, 20, trim);
      rect(0, 5, 32, 13, c.beige);
      rect(2, 2, 28, 4, c.silver);
      windows(2, 9, 7);
      rect(0, 20, 32, 2, c.orange);
      for (const x of [4, 24]) rect(x, 8, 4, 16, c.slate);
      rect(28, 17, 3, 3, c.yellow);
      break;
    case 'windmill':
      rect(13, 9, 6, 23, c.cloud);
      rect(17, 9, 2, 23, c.gray);
      for (let i = -12; i <= 12; i++) {
        rect(14 + i, 13 + i, 4, 1, c.paper);
        rect(14 - i, 13 + i, 4, 1, c.paper);
      }
      oval(16, 13, 3, 3, c.red);
      stone();
      break;
    case 'wheel':
      rect(13, 14, 6, 18, c.slate);
      rect(5, 30, 22, 2, c.gray);
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        for (let i = 2; i < 13; i++) rect(16 + Math.sin(a) * i, 14 + Math.cos(a) * i, 1, 1, c.paper);
        oval(16 + Math.sin(a) * 12, 14 + Math.cos(a) * 12, 2, 2, [c.red, c.yellow, c.teal][j % 3]!);
      }
      oval(16, 14, 4, 4, trim);
      break;

    case 'pagoda':
    case 'castle':
    case 'shrine':
    case 'temple':
    case 'gate':
    case 'house': {
      const pagoda = shape === 'pagoda';
      const castle = shape === 'castle';
      const gate = shape === 'gate';
      const shrine = shape === 'shrine' || pagoda;
      const stories = pagoda ? (/三重/.test(label) ? 3 : 5) : castle ? 3 : gate ? 2 : 1;
      const top = pagoda ? 5 : 1;
      const rise = (29 - top) / stories;
      const temple = shape === 'temple';
      const tile = castle
        ? id === 'aomori-hirosaki-keep'
          ? c.teal
          : rng.pick([c.denim, c.teal, c.slate])
        : shrine || gate || temple
          ? c.slate
          : trim;
      if (pagoda) rect(15, 0, 2, 7, c.gold);
      for (let i = stories - 1; i >= 0; i--) {
        const inset = castle ? (stories - i - 1) * 3 : pagoda ? stories - i : 0;
        const y = top + rise * i;
        const eaves = y + rise * 0.45;
        rect(inset + 3, eaves, 26 - inset * 2, rise * 0.62, shrine ? c.red : castle ? c.paper : c.beige);
        rect(25 - inset, eaves, 4, rise * 0.62, shrine ? c.brick : castle ? c.silver : c.tan);
        for (let j = inset + 4; j < 28 - inset; j += 4)
          rect(j, eaves, 1, rise * 0.59, castle ? c.night : c.brown);
        if (stories === 1) {
          windows(6, 19, 2);
          windows(19, 19, 2);
          rect(3, 25, 26, 4, shrine ? c.brick : c.brown);
        }
        roof(inset, y, 32 - inset * 2, rise * 0.45, tile);
      }
      if (castle) {
        for (const x of [6, 20]) roof(x, 20, 6, 3, tile);
        rect(11, 0, 2, 2, c.gold);
        rect(19, 0, 2, 2, c.gold);
      }
      if (temple || shape === 'shrine') {
        roof(8, 10, 16, 6, tile);
        rect(15, 11, 2, 3, c.gold);
        for (const x of [4, 27]) {
          rect(x, 15, 1, 5, c.bark);
          oval(x, 20, 2, 3, c.red);
          rect(x - 1, 18, 1, 3, c.cream);
        }
      }
      if (gate) {
        rect(10, 23, 12, 7, c.ink);
        for (const x of [6, 23]) rect(x, 22, 3, 8, c.brick);
      } else if (!pagoda) doorway(16, 23);
      stone();
      break;
    }
    case 'street':
      for (const [x, y] of [
        [9, 1],
        [0, 13],
        [17, 13],
      ] as const) {
        rect(x + 1, y + 5, 13, 13, c.beige);
        rect(x + 1, y + 11, 13, 7, c.brown);
        windows(x + 2, y + 8, 3);
        rect(x + 6, y + 11, 4, 7, c.bark);
        roof(x, y, 15, 6, x === 9 ? trim : c.slate);
      }
      rect(0, 30, 32, 2, c.slate);
      break;
    case 'station':
    case 'church':
    case 'hall': {
      const church = shape === 'church',
        station = shape === 'station';
      const wall = church ? c.white : station ? c.tan : rng.pick([c.cloud, c.paper, c.tan, c.silver]);
      rect(0, 10, 32, 21, wall);
      rect(26, 10, 6, 21, c.gray);
      rect(0, 8, 32, 3, c.slate);
      for (const y of [14, 22]) windows(2, y, 7);
      rect(11, 5, 10, 26, wall);
      if (church || station) {
        roof(8, 3, 16, 7, trim);
        if (church) {
          rect(15, 0, 2, 7, c.gold);
          rect(13, 2, 6, 1, c.gold);
        }
        oval(16, 14, 4, 4, c.night);
        oval(16, 14, 3, 3, church ? c.sky : c.paper);
        rect(15, 12, 1, 3, c.slate);
        rect(15, 14, 3, 1, c.slate);
      } else {
        rect(4, 2, 20, 6, c.silver);
        rect(4, 2, 20, 2, c.paper);
        windows(13, 13, 2);
        rect(7, 20, 18, 3, trim);
      }
      stone();
      doorway(16, 25);
      break;
    }
    case 'garden':
      oval(16, 27, 16, 5, c.green);
      for (const [x, y] of [
        [16, 8],
        [6, 17],
        [25, 17],
      ] as const) {
        tree(x, y, /桜|さくら/.test(label) ? c.blush : c.leaf);
        for (let i = 0; i < 4; i++)
          rect(x + rng.int(-4, 2), y + rng.int(-4, 2), 2, 2, /りんご/.test(label) ? c.red : c.lime);
      }
      for (let i = 0; i < 10; i++) rect(rng.int(4, 26), rng.int(26, 29), 2, 2, i % 2 ? c.gold : c.white);
      break;
    case 'rocks':
    case 'falls':
    case 'mountain': {
      const mountain = shape === 'mountain';
      for (const [x, rx, top] of [
        [16, 12, 0],
        [8, 8, 10],
        [25, 7, 15],
      ] as const) {
        for (let y = top; y < 32; y++) {
          const half = Math.ceil(rx * ((y + 1 - top) / (32 - top)) ** (mountain ? 1 : 0.45));
          const snow = mountain && y < top + 5;
          rect(x - half, y, 2 * half, 1, snow ? c.paper : mountain ? c.green : c.silver);
          rect(x, y, half, 1, snow ? c.cloud : mountain ? c.forest : c.slate);
        }
      }
      if (shape === 'falls') {
        rect(11, 4, 9, 25, c.sky);
        rect(11, 4, 2, 25, c.white);
        rect(17, 4, 2, 22, c.ice);
        wave();
        oval(15, 25, 7, 2, c.white);
      } else if (!mountain) wave();
      break;
    }
    case 'wall':
    case 'steps':
      for (let i = 0; i < 8; i++) {
        const inset = 7 - i;
        rect(inset, i * 4, 32 - 2 * inset, 4, c.slate);
        rect(inset, i * 4, 32 - 2 * inset, 2, c.silver);
        if (shape === 'wall') for (let j = inset + 4; j < 32 - inset; j += 7) rect(j, i * 4, 1, 3, c.gray);
      }
      break;
    case 'whirlpool':
      oval(16, 16, 16, 16, c.blue);
      for (let i = 0; i < 120; i++) {
        const r = 14 - i / 10;
        rect(15 + r * Math.cos(i / 6), 15 + r * Math.sin(i / 6), 2, 2, i % 20 < 16 ? c.ice : c.aqua);
      }
      break;
    case 'coast':
      oval(16, 22, 16, 10, c.sand);
      oval(16, 20, 15, 9, c.beige);
      tree(9, 7, c.leaf);
      for (let x = 0; x < 30; x++) {
        const y = 14 + Math.round(4 * Math.cos(x / 6));
        rect(x, y, 1, 7, c.azure);
        rect(x, y + 4, 1, 3, c.aqua);
        rect(x, y + 7, 1, 1, c.white);
      }
      break;
    case 'spa':
    case 'water':
      if (shape === 'spa') {
        for (const x of [6, 14, 22])
          for (let i = 0; i < 15; i++) rect(x + Math.round(Math.sin(i / 2) * 2), i, 2, 1, c.paper);
      } else {
        tree(7, 11, c.leaf);
        tree(17, 7, c.green);
        tree(25, 12, c.leaf);
      }
      oval(16, 23, 16, 9, shape === 'spa' ? c.slate : c.sand);
      oval(16, 22, 14, 7, c.teal);
      oval(16, 23, 12, 5, id === 'aomori-aoike' ? c.blue : c.aqua);
      for (const [x, y] of [
        [7, 21],
        [17, 23],
        [11, 25],
      ] as const)
        rect(x, y, 5, 1, c.ice);
      break;
    case 'tuna':
      rect(14, 17, 4, 12, c.slate);
      for (let i = 0; i < 8; i++) {
        rect(i, 3 + i, 1, 20 - 2 * i, c.navy);
        rect(12 + i, 3 + i / 2, 1, 7, c.denim);
      }
      oval(18, 13, 13, 7, c.silver);
      oval(18, 11, 13, 4, c.navy);
      rect(10, 13, 19, 2, c.sky);
      rect(25, 10, 3, 3, c.white);
      rect(26, 10, 2, 2, c.ink);
      stone();
      break;
    case 'festival': {
      const fan = /扇/.test(label);
      const warm = rng.pick([c.red, c.vermilion, c.berry]);
      rect(4, 22, 24, 7, c.bark);
      for (const x of [7, 24]) oval(x, 29, 3, 3, c.ink);
      for (let i = 0; i < 20; i++) {
        const inset = fan ? Math.round(i / 2) : Math.max(3, 7 - Math.floor(i / 2));
        rect(inset, 2 + i, 32 - 2 * inset, 1, i % 6 === 0 ? c.gold : warm);
      }
      for (const x of [4, 26]) {
        rect(x, 5, 2, 22, c.brown);
        oval(x + 1, 10, 4, 6, c.orange);
        rect(x, 6, 2, 6, c.cream);
      }
      rect(7, 2, 18, 2, c.gold);
      oval(16, 12, 7, 7, c.beige);
      for (const side of [-1, 1]) {
        rect(15 + side * 4, 9, 3, 2, c.ink);
        rect(15 + side * 2, 11, 2, 2, c.ink);
        rect(15 + side * 4, 13, 2, 2, c.red);
      }
      rect(13, 15, 6, 2, c.brick);
      for (let x = 6; x <= 24; x += 4) rect(x, 24, 3, 3, c.gold);
      break;
    }
    case 'doll': {
      const clay = /土偶/.test(label);
      const face = clay ? c.tan : c.beige;
      oval(16, 22, clay ? 11 : 7, 10, clay ? c.brown : c.red);
      oval(16, 8, 11, 8, clay ? c.brown : c.hairBlack);
      oval(16, 10, 10, 6, face);
      for (const x of [11, 21]) {
        if (clay) oval(x, 9, 5, 4, c.brown);
        rect(x - 2, 9, 4, 1, c.ink);
        rect(x - 2, 12, 4, 1, clay ? face : c.blush);
      }
      for (const y of [19, 26]) rect(10, y, 12, 2, clay ? face : c.gold);
      break;
    }
    case 'statue':
      oval(16, 21, 11, 8, c.slate);
      oval(14, 21, 9, 7, c.silver);
      oval(16, 8, 7, 8, c.slate);
      oval(15, 9, 6, 6, c.cloud);
      for (const x of [11, 18]) rect(x, 8, 2, 2, c.gray);
      rect(13, 18, 6, 6, c.gray);
      rect(14, 18, 3, 5, c.cloud);
      stone();
      break;
  }
  // Outline only the silhouette and holes. Never expand past the original cell.
  const result = pixels.slice();
  for (let i = 0; i < pixels.length; i++) {
    if (!pixels[i] && (pixels[i - 1] || pixels[i + 1] || pixels[i - w] || pixels[i + w])) result[i] = c.ink;
  }
  return result;
}
