import { describe, expect, it } from 'vitest';
import { companionTrail } from '../../src/scenes/overworld/fieldPartner';

const open = () => true;

describe('field companion trail', () => {
  it('takes the previous hero tile and follows a corner without cutting it', () => {
    const start = companionTrail(undefined, [4, 4], 'right', open);
    const straight = companionTrail(start, [5, 4], 'right', open);
    const corner = companionTrail(straight, [5, 3], 'up', open);
    expect(start.partner).toEqual([3, 4]);
    expect(straight).toEqual({ hero: [5, 4], partner: [4, 4], facing: 'right' });
    expect(corner).toEqual({ hero: [5, 3], partner: [5, 4], facing: 'right' });
  });

  it('starts on the hero tile when the tile behind is blocked', () => {
    expect(companionTrail(undefined, [4, 4], 'right', () => false).partner).toEqual([4, 4]);
  });

  it('places the partner behind the new hero position after a teleport', () => {
    const start = companionTrail(undefined, [4, 4], 'right', open);
    expect(companionTrail(start, [9, 9], 'up', open).partner).toEqual([9, 10]);
  });
});
