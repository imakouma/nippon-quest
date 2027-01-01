import { diagonalStep } from '../../core/world/playerLocomotion';

/** フィールド移動で何を起こすかの優先順。Scene は結果を実行するだけにする。 */
export type MovementDecision<TBoss, TGate, TInterPrefecture = never> =
  | { kind: 'stand' }
  | { kind: 'midboss' }
  | { kind: 'regionBoss'; boss: TBoss }
  | { kind: 'lockedGate'; gate: TGate }
  | { kind: 'areaBoss' }
  | { kind: 'lastBoss' }
  | { kind: 'lockedInterPrefecture'; link: TInterPrefecture }
  | { kind: 'blocked' }
  | { kind: 'move'; x: number; y: number };

interface MovementInput<TBoss, TGate, TInterPrefecture> {
  from: [number, number];
  delta: [number, number];
  inside(x: number, y: number): boolean;
  indexOf(x: number, y: number): number;
  midBossTile: number | null;
  regionBossAt(index: number): TBoss | undefined;
  gateAt(index: number): TGate | undefined;
  gateOpen(gate: TGate): boolean;
  interPrefectureAt?(index: number): TInterPrefecture | undefined;
  interPrefectureOpen?(link: TInterPrefecture): boolean;
  areaBossTile: number | null;
  lastBossTile: number | null;
  blocked(x: number, y: number): boolean;
  requiresCardinal?(index: number): boolean;
  canTraverse?(fromX: number, fromY: number, toX: number, toY: number): boolean;
}

export function movementDecision<TBoss, TGate, TInterPrefecture = never>(
  input: MovementInput<TBoss, TGate, TInterPrefecture>,
): MovementDecision<TBoss, TGate, TInterPrefecture> {
  const [x, y] = input.from;
  const [dx, dy] = input.delta;
  if (!dx || !dy) return destination(input, x, y, x + dx, y + dy);
  const target = diagonalStep({ x, y }, dx, dy, (a, b) => {
    const { kind } = destination(input, a.x, a.y, b.x, b.y, true);
    return kind === 'move' ? 'open' : kind === 'blocked' ? 'wall' : 'stop';
  });
  return target ? { kind: 'move', ...target } : { kind: 'blocked' };
}

function destination<TBoss, TGate, TInterPrefecture>(
  input: MovementInput<TBoss, TGate, TInterPrefecture>,
  fromX: number,
  fromY: number,
  x: number,
  y: number,
  diagonal = false,
): MovementDecision<TBoss, TGate, TInterPrefecture> {
  if (!input.inside(x, y)) return { kind: 'stand' };
  const index = input.indexOf(x, y);
  if (diagonal && input.requiresCardinal?.(index)) return { kind: 'stand' };
  if (input.midBossTile === index) return { kind: 'midboss' };
  const regionBoss = input.regionBossAt(index);
  if (regionBoss) return { kind: 'regionBoss', boss: regionBoss };
  const gate = input.gateAt(index);
  if (gate && !input.gateOpen(gate)) return { kind: 'lockedGate', gate };
  if (input.areaBossTile === index) return { kind: 'areaBoss' };
  if (input.lastBossTile === index) return { kind: 'lastBoss' };
  const interPrefecture = input.interPrefectureAt?.(index);
  if (diagonal && (interPrefecture || gate)) return { kind: 'stand' };
  if (interPrefecture && !input.interPrefectureOpen?.(interPrefecture))
    return { kind: 'lockedInterPrefecture', link: interPrefecture };
  if (input.canTraverse && !input.canTraverse(fromX, fromY, x, y))
    return { kind: diagonal ? 'stand' : 'blocked' };
  if (gate || interPrefecture) return { kind: 'move', x, y };
  if (input.blocked(x, y)) return { kind: 'blocked' };
  return { kind: 'move', x, y };
}
