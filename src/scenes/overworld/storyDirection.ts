import type { JourneyKind } from '../../rendering/storyJourney';
import type { DialogueLine } from '../../ui/dialogue';

/** Keep the same 3D scene across lines and choices, even when the speaker changes. */
export function journeyLines(kind: JourneyKind, place: string, lines: DialogueLine[], partner?: string) {
  const shot = ['journey', kind, place, ...(partner ? [partner] : [])].join('/');
  return lines.map((line) => ({ ...line, shot }));
}
