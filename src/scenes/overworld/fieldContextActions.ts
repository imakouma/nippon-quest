import type { Dir } from '../../shared/world';
import type { ResolvedContextAction } from './contextAction';
import type { ContextActionView } from '../../ui/field/ContextActionButton';

interface TileTarget {
  tile: number;
}

interface FieldContextActionSources<TNpc, TChest, TRegionBoss> {
  playerTile(): readonly [number, number];
  facing(): Dir;
  indexOf(x: number, y: number): number;
  isCounter(x: number, y: number): boolean;
  phase(): 'idle' | 'turning' | 'stepping' | 'bumping' | 'scripted' | 'frozen';
  busy(): boolean;
  inBattle(): boolean;
  inputLocked(): boolean;
  overlayOwnsInput(): boolean;
  npcs(): ReadonlyMap<number, TNpc>;
  chests(): ReadonlyMap<number, TChest>;
  signs(): ReadonlyMap<number, () => void>;
  midBoss(): TileTarget | null;
  regionBosses(): ReadonlyMap<number, TRegionBoss>;
  areaBoss(): TileTarget | null;
  lastBoss(): TileTarget | null;
  chestUnavailable(chest: TChest): boolean;
  activate(): void;
}

const DELTA: Record<Dir, readonly [number, number]> = {
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
};

/** Keeps one canonical nearby-target resolver for DOM buttons and keyboard input. */
export class FieldContextActions<TNpc, TChest, TRegionBoss> {
  current: ResolvedContextAction | null = null;
  private presentedKind: ResolvedContextAction['kind'] | null = null;

  constructor(private readonly source: FieldContextActionSources<TNpc, TChest, TRegionBoss>) {}

  refresh(): ResolvedContextAction | null {
    this.forDisplay();
    return this.current;
  }

  sync(): boolean {
    return (this.forDisplay()?.kind ?? null) !== this.presentedKind;
  }

  activate(): boolean {
    const action = this.refresh();
    if (!action) return false;
    action.onActivate();
    return true;
  }

  view(translate: (key: string) => string, onActivate: () => void): ContextActionView | null {
    const action = this.forDisplay();
    this.presentedKind = action?.kind ?? null;
    const key =
      action?.kind === 'talk'
        ? 'field.contextTalk'
        : action?.kind === 'open'
          ? 'field.contextOpen'
          : 'field.contextInspect';
    return action ? { kind: action.kind, label: translate(key), onActivate } : null;
  }

  // Locomotion locks interaction, but must not blink a nearby sign's prompt.
  private forDisplay(): ResolvedContextAction | null {
    const phase = this.source.phase();
    this.current = null;
    if (
      phase === 'scripted' ||
      phase === 'frozen' ||
      this.source.busy() ||
      this.source.inputLocked() ||
      this.source.inBattle() ||
      this.source.overlayOwnsInput()
    )
      return null;
    const candidate = this.nearbyAction();
    if (phase !== 'idle') return candidate?.kind === 'inspect' ? candidate : null;
    this.current = candidate;
    return candidate;
  }

  private nearbyAction(): ResolvedContextAction | null {
    const [x, y] = this.source.playerTile();
    const [dx, dy] = DELTA[this.source.facing()];
    const frontX = x + dx;
    const frontY = y + dy;
    const front = this.source.indexOf(frontX, frontY);
    const midBoss = this.source.midBoss();
    const areaBoss = this.source.areaBoss();
    const lastBoss = this.source.lastBoss();
    const regionBoss = this.source.regionBosses().get(front);
    if (midBoss?.tile === front || regionBoss || areaBoss?.tile === front || lastBoss?.tile === front)
      return this.action('talk');

    const npcs = this.source.npcs();
    if (
      npcs.has(front) ||
      (this.source.isCounter(frontX, frontY) && npcs.has(this.source.indexOf(frontX + dx, frontY + dy)))
    )
      return this.action('talk');

    const nearby: number[] = [];
    for (let offsetY = -1; offsetY <= 1; offsetY++)
      for (let offsetX = -1; offsetX <= 1; offsetX++) {
        if ((offsetX === 0 && offsetY === 0) || (offsetX === dx && offsetY === dy)) continue;
        nearby.push(this.source.indexOf(x + offsetX, y + offsetY));
      }
    if (nearby.some((index) => npcs.has(index))) return this.action('talk');

    const current = this.source.indexOf(x, y);
    if (
      [front, current, ...nearby].some((index) => {
        const chest = this.source.chests().get(index);
        return chest !== undefined && !this.source.chestUnavailable(chest);
      })
    )
      return this.action('open');
    if ([front, current, ...nearby].some((index) => this.source.signs().has(index)))
      return this.action('inspect');
    return null;
  }

  private action(kind: ResolvedContextAction['kind']): ResolvedContextAction {
    return { kind, onActivate: this.source.activate };
  }
}
