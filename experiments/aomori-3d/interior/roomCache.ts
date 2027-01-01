import { heroKey, type HeroAppearance } from '../../../src/rendering/characters';
import type { House } from './doorsteps';
import { roomView } from './view';

type View = ReturnType<typeof roomView>;

/** A town owns at most one detached room. Only graphics survive a visit. */
export class RoomCache {
  private current?: { house: House; look?: string; view: View; warmed: boolean };
  private failed?: House;

  constructor(private readonly homes: readonly House[]) {}

  private load(house: House, appearance?: HeroAppearance) {
    const look = appearance && heroKey(appearance, appearance.equipment);
    const last = this.current;
    if (last?.house === house && last.look === look && !last.view.lost()) return last;
    this.release();
    return (this.current = { house, look, view: roomView(house, appearance), warmed: false });
  }

  approach(x: number, z: number, appearance?: HeroAppearance) {
    // Only prepare on the path in front of a door. Keep it while stepping aside or turning.
    const house = this.homes.find(({ approach: p }) => Math.abs(x - p.x) <= 1 && z >= p.z && z <= p.z + 2);
    if (!house) {
      const previous = (this.current?.house ?? this.failed)?.approach;
      if (previous && Math.max(Math.abs(x - previous.x), Math.abs(z - previous.z)) > 5) this.release();
      return;
    }
    if (this.failed === house) return;
    try {
      const previous = this.current;
      const next = this.load(house, appearance);
      // Issue the first shader/geometry upload on a separate frame from construction.
      if (previous === next && !next.warmed) {
        next.view.warm();
        next.warmed = true;
      }
    } catch {
      this.release();
      this.failed = house;
    }
  }

  open(house: House, appearance?: HeroAppearance) {
    const current = this.load(house, appearance);
    current.warmed = true;
    return current.view;
  }

  release() {
    this.current?.view.dispose();
    this.current = undefined;
    this.failed = undefined;
  }
}
