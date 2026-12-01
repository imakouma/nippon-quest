import { describe, expect, it } from 'vitest';
import { placeJournalLabels } from '../../src/ui/field/journalMapTerrain';

describe('journal map labels', () => {
  it('keeps nearby labels separate and within the map', () => {
    const labels = [
      { x: 50, y: 50, width: 40, height: 16 },
      { x: 52, y: 51, width: 48, height: 16 },
      { x: 49, y: 50, width: 36, height: 16 },
    ];
    const positions = placeJournalLabels(labels, 100, 100);
    positions.forEach((point, i) => {
      expect(point.x).toBeGreaterThanOrEqual(labels[i]!.width / 2);
      expect(point.x).toBeLessThanOrEqual(100 - labels[i]!.width / 2);
      positions.slice(0, i).forEach((other, j) => {
        expect(
          Math.abs(point.x - other.x) >= (labels[i]!.width + labels[j]!.width) / 2 + 2 ||
            Math.abs(point.y - other.y) >= (labels[i]!.height + labels[j]!.height) / 2 + 2,
        ).toBe(true);
      });
    });
  });
});
