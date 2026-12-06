import { describe, expect, it } from 'vitest';
import { placeJournalLabels } from '../../src/ui/field/journalMapTerrain';

describe('journal map labels', () => {
  it('places a region name away from the player and the selected goal', () => {
    const label = { x: 50, y: 50, width: 38, height: 16 };
    const pins = [
      { x: 46, y: 49, width: 22, height: 22 },
      { x: 61, y: 49, width: 24, height: 24 },
    ];
    const [position] = placeJournalLabels([label], 100, 100, pins);
    for (const pin of pins) {
      expect(
        Math.abs(position!.x - pin.x) >= (label.width + pin.width) / 2 + 2 ||
          Math.abs(position!.y - pin.y) >= (label.height + pin.height) / 2 + 2,
      ).toBe(true);
    }
  });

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
