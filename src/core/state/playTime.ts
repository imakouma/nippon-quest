import type { GameState } from './schema';

/** 表示中のプレイ時間を秒単位で加算する。 */
export function recordPlayDuration(
  prev: GameState,
  date: string,
  seconds: number,
  now = Date.now(),
): GameState {
  if (!Number.isSafeInteger(seconds) || seconds <= 0) return prev;
  const current = prev.learning.playSecondsByDate[date] ?? 0;
  const total = current + seconds;
  if (!Number.isSafeInteger(current) || current < 0 || !Number.isSafeInteger(total)) return prev;
  return {
    ...prev,
    updatedAt: now,
    learning: {
      ...prev.learning,
      playSecondsByDate: {
        ...prev.learning.playSecondsByDate,
        [date]: total,
      },
    },
  };
}

/** 互換用：表示中のプレイ時間を1分加算する。 */
export function recordPlayMinute(prev: GameState, date: string, now = Date.now()): GameState {
  return recordPlayDuration(prev, date, 60, now);
}

const SECONDS_PER_DAY = 24 * 60 * 60;
const JST_OFFSET_SECONDS = 9 * 60 * 60;

/** 計測した各秒を、その秒が始まった日本時間の日付に記録する。 */
export function recordPlayInterval(
  prev: GameState,
  startedAt: number,
  seconds: number,
  now: number,
): GameState {
  let start = Math.floor(startedAt / 1_000) + JST_OFFSET_SECONDS;
  const end = start + seconds;
  let next = prev;
  while (start < end) {
    const nextMidnight = (Math.floor(start / SECONDS_PER_DAY) + 1) * SECONDS_PER_DAY;
    const boundary = Math.min(end, nextMidnight);
    const date = new Date(start * 1_000).toISOString().slice(0, 10);
    next = recordPlayDuration(next, date, boundary - start, now);
    start = boundary;
  }
  return next;
}
