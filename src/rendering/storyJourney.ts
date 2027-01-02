import world from '../../content/world/japan.json';
import { areas, isRegion, isInset, type RegionId } from '../../experiments/aomori-3d/regions';
import type { StoryShot } from './storyShots';

type Prefecture = Exclude<RegionId, `${string}-enclave`>;
const kinds = ['town', 'chapter', 'mid', 'sign', 'history', 'challenge', 'ending'] as const;
export type JourneyKind = (typeof kinds)[number];
export interface Journey {
  kind: JourneyKind;
  area: Prefecture;
  landmark: string;
}

/** A place from each prefecture's own map, framed like the opening dioramas. */
const vistas: Record<Prefecture, [StoryShot['location'], string]> = {
  hokkaido: ['lake', 'goryokaku'],
  aomori: ['orchard', 'hirosaki-jo'],
  iwate: ['woods', 'chusonji'],
  miyagi: ['harbor', 'matsushima'],
  akita: ['workshop', 'kanto-matsuri'],
  yamagata: ['stream', 'ginzan-onsen'],
  fukushima: ['meadow', 'tsurugajo'],
  ibaraki: ['river', 'kairakuen'],
  tochigi: ['woods', 'nikko-toshogu'],
  gunma: ['stream', 'kusatsu-onsen'],
  saitama: ['workshop', 'kawagoe'],
  chiba: ['sea', 'inubosaki'],
  tokyo: ['workshop', 'tokyo-tower'],
  kanagawa: ['harbor', 'enoshima'],
  niigata: ['river', 'shinanogawa'],
  toyama: ['meadow', 'gokayama'],
  ishikawa: ['stream', 'kenrokuen'],
  fukui: ['woods', 'eiheiji'],
  nagano: ['lake', 'matsumoto-jo'],
  yamanashi: ['river', 'saruhashi'],
  shizuoka: ['harbor', 'fujisan'],
  aichi: ['river', 'nagoya-jo'],
  gifu: ['meadow', 'shirakawago'],
  mie: ['woods', 'ise-jingu'],
  shiga: ['lake', 'hikone-jo'],
  kyoto: ['lake', 'kinkaku'],
  hyogo: ['meadow', 'himeji-jo'],
  osaka: ['river', 'osaka-jo'],
  nara: ['woods', 'horyuji'],
  wakayama: ['stream', 'nachi-no-taki'],
  tottori: ['meadow', 'tottori-sakyu'],
  shimane: ['woods', 'izumo-taisha'],
  yamaguchi: ['river', 'kintaikyo'],
  hiroshima: ['harbor', 'itsukushima'],
  okayama: ['river', 'kurashiki'],
  kagawa: ['meadow', 'kotohiragu'],
  tokushima: ['stream', 'iya-kazurabashi'],
  kochi: ['river', 'shimantogawa'],
  ehime: ['workshop', 'dogo-onsen'],
  fukuoka: ['woods', 'dazaifu'],
  saga: ['meadow', 'yoshinogari'],
  nagasaki: ['river', 'meganebashi'],
  kumamoto: ['meadow', 'kumamoto-jo'],
  oita: ['stream', 'beppu-onsen'],
  miyazaki: ['stream', 'takachiho'],
  kagoshima: ['harbor', 'sakurajima'],
  okinawa: ['harbor', 'shurijo'],
};

export function journeyShot(key: string): StoryShot {
  const [, event, place, partner] = key.split('/');
  const kind = kinds.find((k) => k === event);
  const finale = kind === 'challenge' || kind === 'ending';
  const island = finale ? world.islands.find((i) => i.id === place) : undefined;
  const area = finale ? island?.areas.at(-1) : place;
  if (!kind || !isRegion(area) || isInset(area)) throw new Error('Unknown story setting: ' + key);
  const [location, landmark] = vistas[area];
  const data = areas[area].area;
  const guest =
    kind === 'mid'
      ? data.midBoss
      : kind === 'sign'
        ? data.boss
        : kind === 'history'
          ? data.secret.boss
          : island?.bossId;
  const journal = (kind === 'town' && area !== 'iwate') || kind === 'chapter' || kind === 'ending';
  return {
    id: 0,
    location,
    hero: true,
    partner,
    recruit: undefined,
    third: undefined,
    resident: journal ? 'story-shiori' : undefined,
    guest,
    prop: journal ? 'book' : kind === 'mid' ? 'orb' : undefined,
    night: kind === 'history' || kind === 'challenge' || (kind === 'town' && area === 'akita'),
    journey: { kind, area, landmark },
  };
}
