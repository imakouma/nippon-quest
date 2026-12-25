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
};
export type RegionId = keyof typeof areas;
export const regionIds = Object.keys(areas) as RegionId[];
export const isRegion = (id: unknown): id is RegionId => typeof id === 'string' && Object.hasOwn(areas, id);
export const selectRegion = (id: string | null): RegionId => (isRegion(id) ? id : 'aomori');

export function routeFor(region: RegionId, spawn?: string) {
  const params = new URLSearchParams({ region });
  if (spawn) params.set('spawn', spawn);
  return '?' + params.toString();
}
