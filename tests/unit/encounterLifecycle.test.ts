import { describe, expect, it, vi } from 'vitest';
import { createEffectScope } from '../../src/core/lifecycle/effectScope';
import type { BattleEndPayload, BattleSceneData } from '../../src/scenes/Battle';
import {
  applyEncounterResultPolicy,
  createEncounterLifecycle,
  encounterResultPolicy,
  type EncounterContext,
  type EncounterFlowContext,
  type EncounterFlowRuntimePort,
  type EncounterLifecyclePorts,
  type EncounterResultHandlers,
  type EncounterSource,
} from '../../src/scenes/overworld/encounterLifecycle';

const battle: BattleSceneData = {
  enemyId: 'aomori-ringoron',
  level: 1,
  zone: 'field',
};

const context = (id: string, source: EncounterSource = { type: 'random' }): EncounterContext => ({
  id,
  battle,
  source,
});

const result = (outcome: BattleEndPayload['outcome']): BattleEndPayload => ({ outcome, goldLost: 0 });

const sources: EncounterSource[] = [
  { type: 'random' },
  { type: 'mid-boss' },
  { type: 'area-boss' },
  { type: 'last-boss' },
  { type: 'region-boss', regionId: 'aomori-nebuta' },
  { type: 'island-boss', islandId: 'tohoku' },
  { type: 'arena', opponentId: 'rival-1' },
];

function flowHarness(): EncounterFlowRuntimePort & { releases: number; errors: unknown[] } {
  let running = false;
  let controller: AbortController | null = null;
  const harness: EncounterFlowRuntimePort & { releases: number; errors: unknown[] } = {
    releases: 0,
    errors: [],
    async run<T>(
      _reason: string,
      action: (flow: EncounterFlowContext) => Promise<T>,
    ): Promise<T | undefined> {
      if (running) return undefined;
      running = true;
      controller = new AbortController();
      const scope = createEffectScope({ signal: controller.signal });
      try {
        return await action({
          signal: scope.signal,
          scope,
          throwIfCancelled: () => scope.signal.throwIfAborted(),
        });
      } catch (error) {
        harness.errors.push(error);
        return undefined;
      } finally {
        harness.releases += 1;
        running = false;
        controller = null;
      }
    },
    cancel(reason?: unknown): void {
      controller?.abort(reason);
    },
  };
  return harness;
}

function lifecycleHarness(overrides: Partial<EncounterLifecyclePorts> = {}) {
  const flow = flowHarness();
  const calls: string[] = [];
  const ports: EncounterLifecyclePorts = {
    flow,
    prepareField: vi.fn(async (encounter) => {
      calls.push(`prepare:${encounter.id}`);
    }),
    launchBattle: vi.fn(async (encounter) => {
      calls.push(`launch:${encounter.id}`);
    }),
    restoreField: vi.fn(async (encounter) => {
      calls.push(`restore:${encounter.id}`);
    }),
    applyResult: vi.fn(async (encounter, _result, policy) => {
      calls.push(`apply:${encounter.id}:${policy.type}`);
    }),
    ...overrides,
  };
  return { flow, calls, ports, lifecycle: createEncounterLifecycle(ports) };
}

describe('encounter result policy', () => {
  it('通常戦の勝利はBattle側の通常報酬だけで、敗北時だけ復帰地点へ移す', () => {
    expect(encounterResultPolicy({ type: 'random' }, result('victory'))).toEqual({ type: 'continue' });
    expect(encounterResultPolicy({ type: 'random' }, result('defeat'))).toEqual({ type: 'respawn' });
  });

  it.each(sources.filter((source) => source.type !== 'random' && source.type !== 'arena'))(
    '$type は勝利時だけsource固有進行を反映し、敗北時は復帰地点へ移す',
    (source) => {
      expect(encounterResultPolicy(source, result('victory'))).toEqual({ type: 'complete-source' });
      expect(encounterResultPolicy(source, result('defeat'))).toEqual({ type: 'respawn' });
    },
  );

  it('対戦場は勝敗を対戦場処理へ渡し、敗北しても復帰地点へ移さない', () => {
    const arena: EncounterSource = { type: 'arena', opponentId: 'rival-1' };
    expect(encounterResultPolicy(arena, result('victory'))).toEqual({ type: 'complete-arena', won: true });
    expect(encounterResultPolicy(arena, result('defeat'))).toEqual({ type: 'complete-arena', won: false });
  });

  it('script 戦闘は結果を呼び出し元へ返し、通常の復帰・進行 policy を追加しない', () => {
    const scripted: EncounterSource = { type: 'script' };
    expect(encounterResultPolicy(scripted, result('victory'))).toEqual({ type: 'continue' });
    expect(encounterResultPolicy(scripted, result('defeat'))).toEqual({ type: 'continue' });
  });

  it.each(sources)('$type の逃走・仲間化は追加の進行や敗北ワープを行わない', (source) => {
    const expected = source.type === 'arena' ? { type: 'complete-arena', won: false } : { type: 'continue' };
    expect(encounterResultPolicy(source, result('fled'))).toEqual(expected);
    expect(encounterResultPolicy(source, result('recruited'))).toEqual(expected);
  });

  it('typed source の完了処理を対応する callback だけへ委譲する', async () => {
    const controller = new AbortController();
    const scope = createEffectScope({ signal: controller.signal });
    const flow: EncounterFlowContext = {
      signal: scope.signal,
      scope,
      throwIfCancelled: () => scope.signal.throwIfAborted(),
    };
    const handlers: EncounterResultHandlers = {
      respawn: vi.fn(),
      completeArena: vi.fn(),
      completeMidBoss: vi.fn(),
      completeAreaBoss: vi.fn(),
      completeLastBoss: vi.fn(),
      completeRegionBoss: vi.fn(),
      completeIslandBoss: vi.fn(),
    };

    await applyEncounterResultPolicy(context('random'), { type: 'continue' }, handlers, flow);
    await applyEncounterResultPolicy(context('defeat'), { type: 'respawn' }, handlers, flow);
    await applyEncounterResultPolicy(
      context('arena', { type: 'arena', opponentId: 'rival-1' }),
      { type: 'complete-arena', won: true },
      handlers,
      flow,
    );
    for (const source of sources.filter(
      (candidate) => candidate.type !== 'random' && candidate.type !== 'arena',
    ))
      await applyEncounterResultPolicy(
        context(source.type, source),
        { type: 'complete-source' },
        handlers,
        flow,
      );

    expect(handlers.respawn).toHaveBeenCalledTimes(1);
    expect(handlers.respawn).toHaveBeenCalledWith(flow);
    expect(handlers.completeArena).toHaveBeenCalledWith('rival-1', true);
    expect(handlers.completeMidBoss).toHaveBeenCalledTimes(1);
    expect(handlers.completeAreaBoss).toHaveBeenCalledTimes(1);
    expect(handlers.completeLastBoss).toHaveBeenCalledTimes(1);
    expect(handlers.completeRegionBoss).toHaveBeenCalledWith('aomori-nebuta');
    expect(handlers.completeIslandBoss).toHaveBeenCalledWith('tohoku', flow);
  });
});

describe('encounter lifecycle', () => {
  it('取得済み field flow 内では再取得せず、同じ lifecycle から戦闘結果を返す', async () => {
    const { lifecycle, flow, calls } = lifecycleHarness();
    const controller = new AbortController();
    const scope = createEffectScope({ signal: controller.signal });
    const running = lifecycle.startInFlow(context('script-1', { type: 'script' }), {
      signal: scope.signal,
      scope,
      throwIfCancelled: () => scope.signal.throwIfAborted(),
    });

    await vi.waitFor(() => expect(lifecycle.active?.id).toBe('script-1'));
    const finished = lifecycle.finish('script-1', result('victory'));
    await expect(running).resolves.toEqual(result('victory'));
    await finished;

    expect(flow.releases).toBe(0);
    expect(calls).toEqual([
      'prepare:script-1',
      'launch:script-1',
      'restore:script-1',
      'apply:script-1:continue',
    ]);
  });

  it('同時に二つのencounterを開始しない', async () => {
    const { lifecycle } = lifecycleHarness();
    const first = lifecycle.start(context('enc-1'));

    await vi.waitFor(() => expect(lifecycle.active?.id).toBe('enc-1'));
    await expect(lifecycle.start(context('enc-2'))).resolves.toBe(false);

    await lifecycle.finish('enc-1', result('victory'));
    await expect(first).resolves.toBe(true);
  });

  it('field flowが別処理で使用中なら開始を拒否し、その処理をcancelしない', async () => {
    const flow: EncounterFlowRuntimePort = {
      run: vi.fn(async () => undefined),
      cancel: vi.fn(),
    };
    const { lifecycle } = lifecycleHarness({ flow });

    await expect(lifecycle.start(context('enc-1'))).resolves.toBe(false);
    lifecycle.cancel();

    expect(flow.cancel).not.toHaveBeenCalled();
    expect(lifecycle.active).toBeNull();
  });

  it('一致する最初のresultだけを一度だけ反映する', async () => {
    const { lifecycle, ports, calls } = lifecycleHarness();
    const started = lifecycle.start(context('enc-1', { type: 'mid-boss' }));

    await vi.waitFor(() => expect(lifecycle.active?.id).toBe('enc-1'));
    await lifecycle.finish('old-encounter', result('victory'));
    expect(ports.applyResult).not.toHaveBeenCalled();

    const firstFinish = lifecycle.finish('enc-1', result('victory'));
    await lifecycle.finish('enc-1', result('defeat'));
    await firstFinish;
    await expect(started).resolves.toBe(true);

    expect(ports.applyResult).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['prepare:enc-1', 'launch:enc-1', 'restore:enc-1', 'apply:enc-1:complete-source']);
  });

  it('戦闘直後の結果処理が例外で終わるとfinishはfalseを返す', async () => {
    const failure = new Error('result failed');
    const applyResult = vi.fn().mockRejectedValue(failure);
    const { lifecycle, flow, ports } = lifecycleHarness({ applyResult });
    const started = lifecycle.start(context('enc-1'));

    await vi.waitFor(() => expect(ports.launchBattle).toHaveBeenCalled());
    await expect(lifecycle.finish('enc-1', result('victory'))).resolves.toBe(false);
    await started;
    expect(flow.errors).toEqual([failure]);
    expect(lifecycle.active).toBeNull();
  });

  it('settled結果の再開はBattleを再起動せず、既存policyだけを一度反映する', async () => {
    const { lifecycle, ports, calls } = lifecycleHarness();
    const resumed = await lifecycle.resumeResult(
      context('boss-resume', { type: 'area-boss' }),
      result('victory'),
    );

    expect(resumed).toBe(true);
    expect(ports.prepareField).not.toHaveBeenCalled();
    expect(ports.launchBattle).not.toHaveBeenCalled();
    expect(ports.restoreField).not.toHaveBeenCalled();
    expect(calls).toEqual(['apply:boss-resume:complete-source']);
  });

  it('settled結果の処理が失敗した場合は成功を返さず、再試行できる', async () => {
    const failure = new Error('result failed');
    const applyResult = vi.fn().mockRejectedValueOnce(failure).mockResolvedValueOnce(undefined);
    const { lifecycle, flow } = lifecycleHarness({ applyResult });
    const encounter = context('boss-resume', { type: 'area-boss' });

    await expect(lifecycle.resumeResult(encounter, result('victory'))).resolves.toBe(false);
    expect(flow.errors).toEqual([failure]);
    await expect(lifecycle.resumeResult(encounter, result('victory'))).resolves.toBe(true);
  });

  it('settled結果の処理中にキャンセルされた場合は成功を返さない', async () => {
    const flow = flowHarness();
    const applyResult = vi.fn(async () => flow.cancel());
    const { lifecycle } = lifecycleHarness({ flow, applyResult });

    await expect(lifecycle.resumeResult(context('boss-resume'), result('victory'))).resolves.toBe(false);
  });

  it('cancel後に届いたresultを無視し、fieldを復帰する', async () => {
    const { lifecycle, ports, flow } = lifecycleHarness();
    const started = lifecycle.start(context('enc-1'));

    await vi.waitFor(() => expect(lifecycle.active?.id).toBe('enc-1'));
    lifecycle.cancel();
    await lifecycle.finish('enc-1', result('victory'));
    await expect(started).resolves.toBe(true);

    expect(ports.restoreField).toHaveBeenCalledTimes(1);
    expect(ports.applyResult).not.toHaveBeenCalled();
    expect(flow.releases).toBe(1);
  });

  it('準備中のcancelでもstartの完了前にfieldを一度だけ復帰する', async () => {
    let finishPrepare!: () => void;
    const preparing = new Promise<void>((resolve) => {
      finishPrepare = resolve;
    });
    const { lifecycle, ports } = lifecycleHarness({
      prepareField: vi.fn(() => preparing),
    });
    const started = lifecycle.start(context('enc-1'));

    await vi.waitFor(() => expect(ports.prepareField).toHaveBeenCalledTimes(1));
    lifecycle.cancel();
    finishPrepare();
    await expect(started).resolves.toBe(true);

    expect(ports.restoreField).toHaveBeenCalledTimes(1);
    expect(ports.launchBattle).not.toHaveBeenCalled();
  });

  it('Battle起動に失敗してもfieldを復帰し、次のencounterを開始できる', async () => {
    let launches = 0;
    const { lifecycle, ports, flow } = lifecycleHarness({
      launchBattle: vi.fn(async () => {
        launches += 1;
        if (launches === 1) throw new Error('launch failed');
      }),
    });

    await expect(lifecycle.start(context('enc-1'))).resolves.toBe(true);
    expect(ports.restoreField).toHaveBeenCalledTimes(1);
    expect(flow.errors).toHaveLength(1);

    const second = lifecycle.start(context('enc-2'));
    await vi.waitFor(() => expect(lifecycle.active?.id).toBe('enc-2'));
    await lifecycle.finish('enc-2', result('victory'));
    await expect(second).resolves.toBe(true);
  });

  it('result反映に失敗してもrestoreとfield flow解放を一度だけ行う', async () => {
    const { lifecycle, ports, flow } = lifecycleHarness({
      applyResult: vi.fn(async () => {
        throw new Error('apply failed');
      }),
    });
    const started = lifecycle.start(context('enc-1'));

    await vi.waitFor(() => expect(lifecycle.active?.id).toBe('enc-1'));
    await lifecycle.finish('enc-1', result('victory'));
    await expect(started).resolves.toBe(true);

    expect(ports.restoreField).toHaveBeenCalledTimes(1);
    expect(flow.releases).toBe(1);
    expect(flow.errors).toHaveLength(1);
  });
});
