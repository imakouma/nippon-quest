export type QuestDirection = 'up' | 'down' | 'left' | 'right';

/** 画面の縁に出す目印の方向。到着したマスには矢印を出さない。 */
export function directionToTile(
  from: readonly [number, number],
  to: readonly [number, number],
): QuestDirection | null {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (!dx && !dy) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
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
