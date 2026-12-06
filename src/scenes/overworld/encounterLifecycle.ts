import { encounterLevel } from '../../core/battle/setup';
import {
  decideContentEncounterStep,
  type EncounterSelection,
  type EncounterStepContext,
} from '../../core/encounter/contentAdapter';
import type { EncounterDecision, EncounterPolicyState } from '../../core/encounter/policy';
import type { Rng } from '../../core/rng';
import type { BattleEndPayload, BattleSceneData, EncounterSource } from '../battle/contracts';
import type { FieldFlowContext, FieldFlowRuntime } from './fieldFlowRuntime';
export type { EncounterSource } from '../battle/contracts';

export interface EncounterContext {
  id: string;
  battle: BattleSceneData;
  source: EncounterSource;
}

export type EncounterResult = BattleEndPayload;

export type EncounterResultPolicy =
  | { type: 'continue' }
  | { type: 'complete-source' }
  | { type: 'respawn' }
  | { type: 'complete-arena'; won: boolean };

export interface EncounterResultHandlers {
  respawn(flow: EncounterFlowContext): Promise<void> | void;
  completeArena(opponentId: string, won: boolean): Promise<void> | void;
  completeMidBoss(): Promise<void> | void;
  completeAreaBoss(): Promise<void> | void;
  completeLastBoss(): Promise<void> | void;
  completeRegionBoss(regionId: string): Promise<void> | void;
  completeIslandBoss(islandId: string, flow: EncounterFlowContext): Promise<void> | void;
}

export function encounterResultPolicy(
  source: EncounterSource,
  result: EncounterResult,
): EncounterResultPolicy {
  switch (source.type) {
    case 'arena':
      return { type: 'complete-arena', won: result.outcome === 'victory' };
    case 'aomori-festival':
    case 'aomori-rival':
    case 'aomori-first-wild':
    case 'script':
      return { type: 'continue' };
    case 'random':
      return result.outcome === 'defeat' ? { type: 'respawn' } : { type: 'continue' };
    case 'mid-boss':
    case 'area-boss':
    case 'last-boss':
    case 'region-boss':
    case 'island-boss':
      if (result.outcome === 'victory') return { type: 'complete-source' };
      return result.outcome === 'defeat' ? { type: 'respawn' } : { type: 'continue' };
  }
}

export async function applyEncounterResultPolicy(
  context: EncounterContext,
  policy: EncounterResultPolicy,
  handlers: EncounterResultHandlers,
  flow: EncounterFlowContext,
): Promise<void> {
  if (policy.type === 'continue') return;
  if (policy.type === 'respawn') return handlers.respawn(flow);
  if (policy.type === 'complete-arena') {
    if (context.source.type === 'arena') await handlers.completeArena(context.source.opponentId, policy.won);
    return;
  }
  switch (context.source.type) {
    case 'mid-boss':
      return handlers.completeMidBoss();
    case 'area-boss':
      return handlers.completeAreaBoss();
    case 'last-boss':
      return handlers.completeLastBoss();
    case 'region-boss':
      return handlers.completeRegionBoss(context.source.regionId);
    case 'island-boss':
      return handlers.completeIslandBoss(context.source.islandId, flow);
    case 'random':
    case 'arena':
    case 'aomori-festival':
    case 'aomori-rival':
    case 'aomori-first-wild':
    case 'script':
      return;
  }
}

export type EncounterFlowContext = FieldFlowContext;
export type EncounterFlowRuntimePort = Pick<FieldFlowRuntime, 'run' | 'cancel'>;

export interface EncounterLifecyclePorts {
  flow: EncounterFlowRuntimePort;
  prepareField(context: EncounterContext): Promise<void> | void;
  launchBattle(context: EncounterContext): Promise<void> | void;
  restoreField(context: EncounterContext): Promise<void> | void;
  applyResult(
    context: EncounterContext,
    result: EncounterResult,
    policy: EncounterResultPolicy,
    flow: EncounterFlowContext,
  ): Promise<void> | void;
}

export interface EncounterLifecycle {
  readonly active: EncounterContext | null;
  start(context: EncounterContext): Promise<boolean>;
  startInFlow(context: EncounterContext, flow: EncounterFlowContext): Promise<EncounterResult | null>;
  resumeResult(context: EncounterContext, result: EncounterResult): Promise<boolean>;
  finish(encounterId: string, result: EncounterResult): Promise<boolean>;
  cancel(): void;
}

interface ActiveEncounter {
  context: EncounterContext;
  enteredFlow: boolean;
  acceptingResult: boolean;
  result: Promise<EncounterResult>;
  resolveResult: (result: EncounterResult) => void;
  completed: Promise<boolean>;
  resolveCompleted: (applied: boolean) => void;
  resultApplied: boolean;
  restoreRequired: boolean;
  restore: Promise<void> | null;
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function cancelled(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('Encounter cancelled', 'AbortError');
}

function waitForResult(active: ActiveEncounter, signal: AbortSignal): Promise<EncounterResult> {
  if (signal.aborted) return Promise.reject(cancelled(signal));
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(cancelled(signal));
    signal.addEventListener('abort', onAbort, { once: true });
    void active.result.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

class DefaultEncounterLifecycle implements EncounterLifecycle {
  private current: ActiveEncounter | null = null;

  constructor(private readonly ports: EncounterLifecyclePorts) {}

  get active(): EncounterContext | null {
    return this.current?.context ?? null;
  }

  private activate(context: EncounterContext): ActiveEncounter | null {
    if (this.current) return null;
    const result = deferred<EncounterResult>();
    const completed = deferred<boolean>();
    const active: ActiveEncounter = {
      context,
      enteredFlow: false,
      acceptingResult: true,
      result: result.promise,
      resolveResult: result.resolve,
      completed: completed.promise,
      resolveCompleted: completed.resolve,
      resultApplied: false,
      restoreRequired: false,
      restore: null,
    };
    this.current = active;
    return active;
  }

  private async runActive(active: ActiveEncounter, flow: EncounterFlowContext): Promise<EncounterResult> {
    const { context } = active;
    active.enteredFlow = true;
    const restoreOnce = () =>
      (active.restore ??= Promise.resolve()
        .then(() => this.ports.restoreField(context))
        .then(() => undefined));

    try {
      flow.throwIfCancelled();
      active.restoreRequired = true;
      await this.ports.prepareField(context);
      flow.throwIfCancelled();
      await this.ports.launchBattle(context);
      const battleResult = await waitForResult(active, flow.signal);
      flow.throwIfCancelled();
      await restoreOnce();
      await this.ports.applyResult(
        context,
        battleResult,
        encounterResultPolicy(context.source, battleResult),
        flow,
      );
      active.resultApplied = true;
      return battleResult;
    } finally {
      if (active.restoreRequired) await restoreOnce();
    }
  }

  private async complete(active: ActiveEncounter): Promise<void> {
    try {
      if (active.restoreRequired) {
        active.restore ??= Promise.resolve()
          .then(() => this.ports.restoreField(active.context))
          .then(() => undefined);
        await active.restore;
      }
    } finally {
      if (this.current === active) this.current = null;
      active.acceptingResult = false;
      active.resolveCompleted(active.resultApplied);
    }
  }

  async start(context: EncounterContext): Promise<boolean> {
    const active = this.activate(context);
    if (!active) return false;
    let started = false;

    try {
      await this.ports.flow.run(`encounter-${context.source.type}`, async (flow) => {
        started = true;
        await this.runActive(active, flow);
      });
      return started;
    } finally {
      await this.complete(active);
    }
  }

  async startInFlow(context: EncounterContext, flow: EncounterFlowContext): Promise<EncounterResult | null> {
    const active = this.activate(context);
    if (!active) return null;
    try {
      return await this.runActive(active, flow);
    } finally {
      await this.complete(active);
    }
  }

  async finish(encounterId: string, result: EncounterResult): Promise<boolean> {
    const active = this.current;
    if (!active || !active.acceptingResult || active.context.id !== encounterId) return false;
    active.acceptingResult = false;
    active.resolveResult(result);
    return active.completed;
  }

  async resumeResult(context: EncounterContext, result: EncounterResult): Promise<boolean> {
    if (this.current) return false;
    const resumed = await this.ports.flow.run(`encounter-result-${context.source.type}`, async (flow) => {
      await this.ports.applyResult(context, result, encounterResultPolicy(context.source, result), flow);
      flow.throwIfCancelled();
      return true;
    });
    return resumed === true;
  }

  cancel(): void {
    const active = this.current;
    if (!active) return;
    active.acceptingResult = false;
    if (active.enteredFlow) {
      if (active.restoreRequired)
        active.restore ??= Promise.resolve()
          .then(() => this.ports.restoreField(active.context))
          .then(() => undefined);
      this.ports.flow.cancel();
    }
  }
}

export function createEncounterLifecycle(ports: EncounterLifecyclePorts): EncounterLifecycle {
  return new DefaultEncounterLifecycle(ports);
}

export function battleFromEncounterDecision(
  decision: EncounterDecision<EncounterSelection>,
  heroLevel: () => number,
  rng: Rng,
): BattleSceneData | null {
  if (decision.kind === 'none') return null;
  const { enemyId, zone, ground } = decision.encounter;
  return { enemyId, level: encounterLevel(heroLevel(), rng), zone, ...(ground ? { ground } : {}) };
}

export function resolveEncounterStep(input: {
  state: EncounterPolicyState;
  context: EncounterStepContext;
  rng: Rng;
  heroLevel: () => number;
  suppressed?: boolean;
}): { state: EncounterPolicyState; battle: BattleSceneData | null } {
  const result = decideContentEncounterStep(input.state, input.context, input.rng, input.suppressed);
  return {
    state: result.state,
    battle: battleFromEncounterDecision(result.decision, input.heroLevel, input.rng),
  };
}
