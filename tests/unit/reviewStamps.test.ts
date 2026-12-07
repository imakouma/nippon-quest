import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { gameStateSchema } from '../../src/core/state/schema';
import {
  availableReviewCards,
  nextPendingReviewStamp,
  exchangeReviewCard,
  reviewCardExchangeRewards,
  pressReviewStamp,
  reviewStampRewards,
} from '../../src/core/progression/reviewStamps';

describe('review stamps', () => {
  it('keeps the pending order and stops reading old stamps once no candidate remains', () => {
    const { learning } = createNewGame({ name: 'test', grade: 3 }, 100);
    learning.pendingReviewStamps = ['q1', 'q1', 'q2', 'q3'];
    expect(nextPendingReviewStamp(learning)).toBe('q1');
    let tailReads = 0;
    const stamp = { questionId: 'q1', at: 100, x: 0, y: 0, seed: 0 };
    learning.reviewStamps = [
      stamp,
      {
        ...stamp,
        get questionId() {
          tailReads++;
          return 'old';
        },
      },
    ];
    expect(nextPendingReviewStamp(learning)).toBe('q2');
    expect(tailReads).toBe(1);
    learning.pendingReviewStamps = ['q1'];
    expect(nextPendingReviewStamp(learning)).toBeUndefined();
    expect(tailReads).toBe(1);
  });

  it('persists the stamp and milestone reward once and starts a second card', () => {
    let game = createNewGame({ name: 'test', grade: 3 }, 100);
    expect(gameStateSchema.parse(game).learning.reviewStamps).toBeUndefined();
    for (let i = 1; i <= 13; i++) {
      const questionId = 'question-' + i;
      game.learning.pendingReviewStamps = [questionId];
      const stamp = { questionId, at: 100 + i, x: 0.08, y: -0.04, seed: 45 };
      game = pressReviewStamp(game, stamp);
      expect(pressReviewStamp(game, stamp)).toBe(game);
    }
    const saved = gameStateSchema.parse(JSON.parse(JSON.stringify(game)));
    expect(saved.learning.reviewStamps).toHaveLength(13);
    expect(saved.learning.reviewStamps?.[0]).toMatchObject({ x: 0.08, y: -0.04, seed: 45 });
    expect(availableReviewCards(saved.learning)).toBe(1);
    for (const reward of reviewStampRewards) expect(saved.inventory[reward.itemId]).toBe(1);
    saved.learning.redeemedReviewCards = 1;
    expect(availableReviewCards(saved.learning)).toBe(0);
  });
});

describe('review card exchange', () => {
  it('consumes cards and grants a reward exactly once per successful exchange', () => {
    const game = createNewGame({ name: 'test', grade: 3 }, 100);
    game.learning.reviewStamps = Array.from({ length: 12 }, (_, i) => ({
      questionId: `q-${i}`,
      at: 100,
      x: 0,
      y: 0,
      seed: 0,
    }));
    const reward = reviewCardExchangeRewards[0];
    const next = exchangeReviewCard(game, reward, 200)!;
    expect(availableReviewCards(next.learning)).toBe(0);
    expect(next.inventory[reward.itemId]).toBe((game.inventory[reward.itemId] ?? 0) + reward.quantity);
    expect(next.dex.items).toContain(reward.itemId);
    expect(exchangeReviewCard(next, reward, 201)).toBeNull();
    const saved = gameStateSchema.parse(JSON.parse(JSON.stringify(next)));
    expect(exchangeReviewCard(saved, reward, 202)).toBeNull();
  });

  it('rejects insufficient cards and inventory overflow without changing state', () => {
    const game = createNewGame({ name: 'test', grade: 3 }, 100);
    const reward = reviewCardExchangeRewards[0];
    expect(exchangeReviewCard(game, reward)).toBeNull();
    game.learning.reviewStamps = Array.from({ length: 12 }, (_, i) => ({
      questionId: `q-${i}`,
      at: 100,
      x: 0,
      y: 0,
      seed: 0,
    }));
    game.inventory[reward.itemId] = Number.MAX_SAFE_INTEGER;
    expect(exchangeReviewCard(game, reward)).toBeNull();
    expect(game.learning.redeemedReviewCards).toBeUndefined();
  });
});
