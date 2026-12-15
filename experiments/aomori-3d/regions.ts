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

// This entry is only built by the local walk preview. Keep the permitted destinations
// explicit so a link drawn at the edge of Tohoku cannot open an unfinished field.
export const areas = {
  hokkaido: { area: hokkaido, map: hokkaidoMap, atlas: hokkaidoAtlas },
  aomori: { area: aomori, map: aomoriMap, atlas: aomoriAtlas },
  iwate: { area: iwate, map: iwateMap, atlas: iwateAtlas },
  akita: { area: akita, map: akitaMap, atlas: akitaAtlas },
  miyagi: { area: miyagi, map: miyagiMap, atlas: miyagiAtlas },
  yamagata: { area: yamagata, map: yamagataMap, atlas: yamagataAtlas },
  fukushima: { area: fukushima, map: fukushimaMap, atlas: fukushimaAtlas },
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
