import { areas } from '../regions';
import labels from '../content/appleTown.json';
import east from '../content/eastRooms.json';
import west from '../content/westRooms.json';
import northern from '../content/northernRooms.json';
import type { House, Piece } from './plan';

const rooms = { ...northern, ...east, ...west };

export function roomName({ town, role }: House) {
  if (town !== 'aomori' && (role === 'shop' || role === 'smith')) return rooms[town][role];
  return labels.names[role];
}
export function roomText({ town, role }: House, piece: Piece) {
  if (piece === 'keeper' || piece === 'counter') {
    if (town !== 'aomori') {
      if (role === 'inn' || role === 'barber') return rooms[town][role];
      if (role === 'smith' && town === 'miyagi') return northern.miyagi.greeting;
      const owner = areas[town].area.town.npcs.find((n) => n.role === role);
      const line = owner?.dialogue?.[0]?.text;
      if (line) return line;
    }
    return labels.signs[role];
  }
  if (piece === 'keepsake' || piece === 'specialty' || piece === 'workbench') {
    if (town === 'aomori') throw new Error('No regional furniture in Apple Town');
    return rooms[town][piece];
  }
  return labels.inspectText[piece];
}
