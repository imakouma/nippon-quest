export type QuestDirection =
  'up' | 'upRight' | 'right' | 'downRight' | 'down' | 'downLeft' | 'left' | 'upLeft';

/** 目的地の角度を８方向の読み上げに変える。 */
export function directionToTile(
  from: readonly [number, number],
  to: readonly [number, number],
): QuestDirection | null {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (!dx && !dy) return null;
  const directions: QuestDirection[] = [
    'up',
    'upRight',
    'right',
    'downRight',
    'down',
    'downLeft',
    'left',
    'upLeft',
  ];
  const angle = Math.atan2(dx, -dy);
  return directions[(Math.round(angle / (Math.PI / 4)) + 8) % 8]!;
}

/** 960×540の表示領域内で、目的地に向かう線と内側の縁の交点。 */
export function guidanceMarker(
  from: readonly [number, number],
  to: readonly [number, number],
): { x: number; y: number; angle: number } | null {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (!dx && !dy) return null;
  const distance = Math.min(dx ? 235 / Math.abs(dx) : Infinity, dy ? 150 / Math.abs(dy) : Infinity);
  return { x: 480 + dx * distance, y: 270 + dy * distance, angle: (Math.atan2(dx, -dy) * 180) / Math.PI };
}

/** 開いている地域間の関所をたどり、未完了の地域へ向かう最初の関所を返す。 */
export function nextRegionGate(
  current: string,
  targets: readonly string[],
  gates: readonly { tile: number; between: readonly [string, string]; open: boolean }[],
): number | null {
  const visited = new Set([current]);
  const queue: Array<{ region: string; first: number | null }> = [{ region: current, first: null }];
  for (const step of queue) {
    for (const gate of gates) {
      if (!gate.open) continue;
      const next =
        gate.between[0] === step.region
          ? gate.between[1]
          : gate.between[1] === step.region
            ? gate.between[0]
            : null;
      if (!next || visited.has(next)) continue;
      const first = step.first ?? gate.tile;
      if (targets.includes(next)) return first;
      visited.add(next);
      queue.push({ region: next, first });
    }
  }
  return null;
}
