// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/ui/QuestionFrame', () => ({ QuestionFrame: () => null }));
import aomori from '../../content/prefectures/aomori.json';
import settings from '../../content/balance/settings.json';
import type { ContentIndex } from '../../src/core/content/loader';
import type { AreaEvent, Settings } from '../../src/core/content/schemas';
import { createNewGame } from '../../src/core/state/newGame';
import * as questionEngine from '../../src/questions/engine';
import { recordPlayDuration } from '../../src/core/state/playTime';
import { QuestionBank } from '../../src/questions/engine/bank';
import { askEventQuestion, runAreaEventFlow } from '../../src/scenes/overworld/eventRuntimePorts';
import { createFieldFlowRuntime } from '../../src/scenes/overworld/fieldFlowRuntime';
import type { EncounterLifecycle } from '../../src/scenes/overworld/encounterLifecycle';
import type { MapTransitionPorts } from '../../src/scenes/overworld/mapTransitionPipeline';

describe('津軽海峡イベントの問題が未出題の場合', () => {
  it.each([
    [1, true],
    [2, true],
    [1, false],
    [2, false],
  ] as const)('小%sで問題バンク%sでも完了にせず、再挑戦できる', async (grade, loaded) => {
    let game = createNewGame({ name: 'ハル', grade }, 0);
    const event = aomori.events.find((entry) => entry.id === 'aomori-ev-kaikyo') as AreaEvent;
    const noQuestion = vi.fn(async () => undefined);
    const reportError = vi.fn();
    const flowRuntime = createFieldFlowRuntime({
      lockInput: vi.fn(),
      releaseInput: vi.fn(),
      cleanupTransientUi: vi.fn(),
      reportError,
    });
    let rewardSnapshot: typeof game | undefined;
    const showReward = vi.fn(async () => {
      rewardSnapshot = structuredClone(game);
    });
    const root = document.createElement('div');
    let answered = false;
    const run = () =>
      runAreaEventFlow({
        event,
        eventId: event.id,
        stamp: 'aomori:tsugaru-kaikyo',
        flowRuntime,
        motifBlurb: '',
        standStill: vi.fn(),
        arrive: async () => [],
        checkSpecialty: async () => undefined,
        landmarkSpeaker: '',
        stampOwned: '',
        legacyPrompt: { ask: 'ちょうせん？', choices: ['はい', 'いいえ'], later: 'またね' },
        encounter: {} as EncounterLifecycle,
        transitions: () => ({}) as MapTransitionPorts,
        getGame: () => game,
        setGame: (next) => {
          game = next;
        },
        dialogue: async () => undefined,
        choose: async () => 0,
        question: (request) =>
          answered
            ? Promise.resolve(0)
            : askEventQuestion({
                request,
                title: '',
                hint: '',
                root,
                getGame: () => game,
                content: { settings: settings as Settings } as ContentIndex,
                bank: loaded ? new QuestionBank() : undefined,
                rng: { next: () => 0 },
                speak: () => undefined,
                noQuestion,
              }),
        movement: async () => undefined,
        showReward,
        onFlagSet: vi.fn(),
        nextEncounterId: () => 'test',
        battleData: () => ({ enemyId: 'test', level: 1, zone: 'field', isBoss: false }),
      });
    await run();
    expect(noQuestion).toHaveBeenCalledTimes(1);
    expect(game.progress.eventsDone).not.toContain(event.id);
    expect(showReward).not.toHaveBeenCalled();
    await run();
    expect(noQuestion).toHaveBeenCalledTimes(2);
    expect(game.progress.eventsDone).not.toContain(event.id);
    answered = true;
    await run();
    expect(game.progress.eventsDone).toContain(event.id);
    expect(showReward).toHaveBeenCalledTimes(1);
    expect(rewardSnapshot?.progress.eventsDone).toContain(event.id);
    expect(rewardSnapshot?.player.xp).toBeGreaterThan(0);
    game = rewardSnapshot!;
    await run();
    expect(showReward).toHaveBeenCalledTimes(1);
    expect(reportError).not.toHaveBeenCalled();
  });
});

it('名所問題の回答をプレイ時間更新後の状態に記録する', async () => {
  let game = createNewGame({ name: 'ハル', grade: 1 }, 0);
  const original = game;
  const questionId = 'sansu.g1.tashizan.0002';
  const ask = vi.spyOn(questionEngine, 'ask').mockImplementation(async (env) => {
    game = recordPlayDuration(game, '2026-12-03', 60);
    const result = { questionId, score: 0.5, timeMs: 1, attempts: 1 };
    env.onResult?.(
      { id: questionId, type: 'choice', subject: 'sansu', grade: 1, unit: 'sansu.g1.tashizan', payload: {} },
      result,
      0,
    );
    return { ...result, timeLimitMs: 10_000, unit: 'sansu.g1.tashizan', subject: 'sansu' };
  });

  try {
    await expect(
      askEventQuestion({
        request: { subject: 'sansu', gradeRange: [1, 1] },
        title: '',
        hint: '',
        root: document.createElement('div'),
        getGame: () => game,
        content: { settings: settings as Settings } as ContentIndex,
        bank: new QuestionBank(),
        rng: { next: () => 0 },
        speak: vi.fn(),
        noQuestion: vi.fn(),
      }),
    ).resolves.toBe(0.5);

    expect(game.learning.playSecondsByDate['2026-12-03']).toBe(60);
    expect(Object.keys(game.learning.conceptStates).length).toBeGreaterThan(0);
    expect(original.learning.conceptStates).toEqual({});
  } finally {
    ask.mockRestore();
  }
});
