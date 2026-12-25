import hokkaido from '../../content/prefectures/hokkaido.json';
import hokkaidoMap from '../../maps/hokkaido-field.json';
import hokkaidoAtlas from '../../assets/field-objects/hokkaido/landmarks.json';
import aomori from '../../content/prefectures/aomori.json';
import aomoriMap from '../../maps/aomori-field.json';
import aomoriAtlas from '../../assets/field-objects/aomori/landmarks.json';
import iwate from '../../content/prefectures/iwate.json';
import iwateMap from '../../maps/iwate-field.json';
import iwateAtlas from '../../assets/field-objects/iwate/landmarks.json';
import akita from '../../content/prefectures/akita.json';
import akitaMap from '../../maps/akita-field.json';
import akitaAtlas from '../../assets/field-objects/akita/landmarks.json';
import miyagi from '../../content/prefectures/miyagi.json';
import miyagiMap from '../../maps/miyagi-field.json';
import miyagiAtlas from '../../assets/field-objects/miyagi/landmarks.json';
import yamagata from '../../content/prefectures/yamagata.json';
import yamagataMap from '../../maps/yamagata-field.json';
import yamagataAtlas from '../../assets/field-objects/yamagata/landmarks.json';
import fukushima from '../../content/prefectures/fukushima.json';
import fukushimaMap from '../../maps/fukushima-field.json';
import fukushimaAtlas from '../../assets/field-objects/fukushima/landmarks.json';

import ibaraki from '../../content/prefectures/ibaraki.json';
import ibarakiMap from '../../maps/ibaraki-field.json';
import ibarakiAtlas from '../../assets/field-objects/ibaraki/landmarks.json';
import tochigi from '../../content/prefectures/tochigi.json';
import tochigiMap from '../../maps/tochigi-field.json';
import tochigiAtlas from '../../assets/field-objects/tochigi/landmarks.json';
import gunma from '../../content/prefectures/gunma.json';
import gunmaMap from '../../maps/gunma-field.json';
import gunmaAtlas from '../../assets/field-objects/gunma/landmarks.json';
import saitama from '../../content/prefectures/saitama.json';
import saitamaMap from '../../maps/saitama-field.json';
import saitamaAtlas from '../../assets/field-objects/saitama/landmarks.json';
import chiba from '../../content/prefectures/chiba.json';
import chibaMap from '../../maps/chiba-field.json';
import chibaAtlas from '../../assets/field-objects/chiba/landmarks.json';
import tokyo from '../../content/prefectures/tokyo.json';
import tokyoMap from '../../maps/tokyo-field.json';
import tokyoAtlas from '../../assets/field-objects/tokyo/landmarks.json';
import kanagawa from '../../content/prefectures/kanagawa.json';
import kanagawaMap from '../../maps/kanagawa-field.json';
import kanagawaAtlas from '../../assets/field-objects/kanagawa/landmarks.json';
import islandMap from '../../maps/tokyo-enclave.json';

import niigata from '../../content/prefectures/niigata.json';
import niigataMap from '../../maps/niigata-field.json';
import niigataAtlas from '../../assets/field-objects/niigata/landmarks.json';
import toyama from '../../content/prefectures/toyama.json';
import toyamaMap from '../../maps/toyama-field.json';
import toyamaAtlas from '../../assets/field-objects/toyama/landmarks.json';
import ishikawa from '../../content/prefectures/ishikawa.json';
import ishikawaMap from '../../maps/ishikawa-field.json';
import ishikawaAtlas from '../../assets/field-objects/ishikawa/landmarks.json';
import fukui from '../../content/prefectures/fukui.json';
import fukuiMap from '../../maps/fukui-field.json';
import fukuiAtlas from '../../assets/field-objects/fukui/landmarks.json';
import nagano from '../../content/prefectures/nagano.json';
import naganoMap from '../../maps/nagano-field.json';
import naganoAtlas from '../../assets/field-objects/nagano/landmarks.json';
import yamanashi from '../../content/prefectures/yamanashi.json';
import yamanashiMap from '../../maps/yamanashi-field.json';
import yamanashiAtlas from '../../assets/field-objects/yamanashi/landmarks.json';
import shizuoka from '../../content/prefectures/shizuoka.json';
import shizuokaMap from '../../maps/shizuoka-field.json';
import shizuokaAtlas from '../../assets/field-objects/shizuoka/landmarks.json';
import aichi from '../../content/prefectures/aichi.json';
import aichiMap from '../../maps/aichi-field.json';
import aichiAtlas from '../../assets/field-objects/aichi/landmarks.json';
import gifu from '../../content/prefectures/gifu.json';
import gifuMap from '../../maps/gifu-field.json';
import gifuAtlas from '../../assets/field-objects/gifu/landmarks.json';
import mie from '../../content/prefectures/mie.json';
import mieMap from '../../maps/mie-field.json';
import mieAtlas from '../../assets/field-objects/mie/landmarks.json';
import sadoMap from '../../maps/niigata-enclave.json';
import labels from './content/ja.json';

// Only allow travel to the outdoor maps included in this preview.
export const areas = {
  hokkaido: { area: hokkaido, map: hokkaidoMap, atlas: hokkaidoAtlas },
  aomori: { area: aomori, map: aomoriMap, atlas: aomoriAtlas },
  iwate: { area: iwate, map: iwateMap, atlas: iwateAtlas },
  akita: { area: akita, map: akitaMap, atlas: akitaAtlas },
  miyagi: { area: miyagi, map: miyagiMap, atlas: miyagiAtlas },
  yamagata: { area: yamagata, map: yamagataMap, atlas: yamagataAtlas },
  fukushima: { area: fukushima, map: fukushimaMap, atlas: fukushimaAtlas },
  ibaraki: { area: ibaraki, map: ibarakiMap, atlas: ibarakiAtlas },
  tochigi: { area: tochigi, map: tochigiMap, atlas: tochigiAtlas },
  gunma: { area: gunma, map: gunmaMap, atlas: gunmaAtlas },
  saitama: { area: saitama, map: saitamaMap, atlas: saitamaAtlas },
  chiba: { area: chiba, map: chibaMap, atlas: chibaAtlas },
  tokyo: { area: tokyo, map: tokyoMap, atlas: tokyoAtlas },
  kanagawa: { area: kanagawa, map: kanagawaMap, atlas: kanagawaAtlas },
  'tokyo-enclave': { area: { ...tokyo, name: labels.islands }, map: islandMap, atlas: tokyoAtlas },
  niigata: { area: niigata, map: niigataMap, atlas: niigataAtlas },
  toyama: { area: toyama, map: toyamaMap, atlas: toyamaAtlas },
  ishikawa: { area: ishikawa, map: ishikawaMap, atlas: ishikawaAtlas },
  fukui: { area: fukui, map: fukuiMap, atlas: fukuiAtlas },
  nagano: { area: nagano, map: naganoMap, atlas: naganoAtlas },
  yamanashi: { area: yamanashi, map: yamanashiMap, atlas: yamanashiAtlas },
  shizuoka: { area: shizuoka, map: shizuokaMap, atlas: shizuokaAtlas },
  aichi: { area: aichi, map: aichiMap, atlas: aichiAtlas },
  gifu: { area: gifu, map: gifuMap, atlas: gifuAtlas },
  mie: { area: mie, map: mieMap, atlas: mieAtlas },
  'niigata-enclave': { area: { ...niigata, name: labels.sado }, map: sadoMap, atlas: niigataAtlas },
};
export type RegionId = keyof typeof areas;
export const regionIds = Object.keys(areas) as RegionId[];
export const isRegion = (id: unknown): id is RegionId => typeof id === 'string' && Object.hasOwn(areas, id);
export const selectRegion = (id: string | null): RegionId => (isRegion(id) ? id : 'aomori');

export const travelGroups = ['north', 'kanto', 'chubu'] as const;
export function travelGroup(id: RegionId) {
  const island = areas[id].area.island;
  if (island === 'kanto') return 'kanto';
  if (island === 'hokuriku' || island === 'koshinetsu' || island === 'tokai') return 'chubu';
  return 'north';
}
export const mapKey = (id: RegionId) => (id.endsWith('-enclave') ? id : areas[id].area.mapKeys.field);
const byMap = new Map(regionIds.map((id) => [mapKey(id), id] as const));
export function outdoorTarget(target: unknown) {
  return typeof target === 'string' ? byMap.get(target) : undefined;
}

export function routeFor(region: RegionId, spawn?: string) {
  const params = new URLSearchParams({ region });
  if (spawn) params.set('spawn', spawn);
  return '?' + params.toString();
}
