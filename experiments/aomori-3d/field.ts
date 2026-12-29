import { dungeonFromQuery } from '../../src/shared/walkDungeons';
import { townFromQuery } from '../../src/shared/walkTowns';
import { createField } from './fieldModel';
import { selectRegion } from './regions';
export type { Point } from './fieldModel';

// A full page transition releases the previous world's GPU resources.
// Select the field once before any geometry or input handlers are created.
const query = new URLSearchParams(
  globalThis.document?.querySelector('#field-stage > #field') ? globalThis.location.search : '',
);
const dungeon = dungeonFromQuery(query.get('dungeon'));
export const field = createField(
  townFromQuery(query) ?? dungeon?.id ?? selectRegion(query.get('region')),
  query.get('spawn'),
  query.get('spot'),
);
export const {
  id: regionId,
  area,
  frames,
  fieldWidth,
  fieldHeight,
  tileSize,
  background,
  objects,
  landmarks,
  elevation,
  base,
  start,
  tileAt,
  level,
  height,
  regionName,
  treeAt,
  structureTiles,
  walkable,
  nearbyPlace,
} = field;
