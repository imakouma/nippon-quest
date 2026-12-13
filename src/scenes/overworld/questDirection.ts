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
  const distance = Math.min(dx ? 440 / Math.abs(dx) : Infinity, dy ? 235 / Math.abs(dy) : Infinity);
  let x = 480 + dx * distance;
  let y = 270 + dy * distance;
  // 地図・目標欄・メニューをよける。矢印の角度は変えない。
  if (y <= 35.001) x = Math.max(225, Math.min(545, x));
  else if (x <= 40.001 && y < 325) y = 325;
  else if (x >= 919.999 && y < 95) y = 95;
  return { x, y, angle: (Math.atan2(dx, -dy) * 180) / Math.PI };
}

/** 開いている地域間の関所をたどり、未完了の地域へ向かう最初の関所を返す。 */
export function nextRegionGate(
  current: string,
  targets: readonly string[],
  gates: readonly { tile: number; between: readonly [string, string]; open: boolean }[],
): number | null {
  const gatesByRegion = new Map<string, Array<{ next: string; tile: number }>>();
  for (const gate of gates) {
    if (!gate.open) continue;
    const [from, to] = gate.between;
    for (const [region, next] of [
      [from, to],
      [to, from],
    ] as const) {
      const neighbors = gatesByRegion.get(region);
      const link = { next, tile: gate.tile };
      if (neighbors) neighbors.push(link);
      else gatesByRegion.set(region, [link]);
    }
  }
  const visited = new Set([current]);
  const queue: Array<{ region: string; first: number | null }> = [{ region: current, first: null }];
  for (const step of queue) {
    const neighbors = gatesByRegion.get(step.region);
    if (!neighbors) continue;
    for (const { next, tile } of neighbors) {
      if (!next || visited.has(next)) continue;
      const first = step.first ?? tile;
      if (targets.includes(next)) return first;
      visited.add(next);
      queue.push({ region: next, first });
    }
  }
  return null;
}
