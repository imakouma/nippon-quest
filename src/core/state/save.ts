/**
 * セーブ／ロード。ゲストは端末内、任意ログイン時はアカウント別に保存・同期する。
 * 保護者メニューから JSON エクスポート／インポートできる。
 */
import localforage from 'localforage';
import {
  HARU_BODY_TYPE_COUNT,
  STARTER_HAIR_COLOR_COUNT,
  STARTER_HAIR_STYLE_COUNT,
} from '../../shared/haruAppearance';
import { accountSession, initializeAccount } from './accountSession';
import type { NewGameOptions } from './newGame';
import { SCHEMA_VERSION, gameStateSchema, type GameState } from './schema';
import { SLOTS, type SlotId, type SlotSummary } from './slots';
export { SLOTS, type SlotId, type SlotSummary } from './slots';

const store = localforage.createInstance({ name: 'nihonquest', storeName: 'saves' });
const key = (slot: SlotId) => `save:${slot}`;
const backupKey = (slot: SlotId) => `backup:${slot}`;
const saveQueues = new Map<SlotId, Promise<void>>();
const STARTUP_RETRY_KEY = 'nq:retry-title-action';
const STALE_CHUNK_RELOAD_KEY = 'nq:stale-chunk-reload';

export type StartupRetryAction = (
  { type: 'start'; options: NewGameOptions; slot: SlotId } | { type: 'continue'; slot: SlotId }
) & { owner?: string | null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoundedInteger(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

function isNewGameOptions(value: unknown): value is NewGameOptions {
  if (!isRecord(value)) return false;
  if (typeof value.name !== 'string' || value.name.length < 1 || value.name.length > 6) return false;
  if (![1, 2, 3, 4, 5, 6].includes(value.grade as number)) return false;
  if (value.appearance === undefined) return true;
  if (!isRecord(value.appearance)) return false;
  return (
    isBoundedInteger(value.appearance.hair, STARTER_HAIR_COLOR_COUNT - 1) &&
    isBoundedInteger(value.appearance.skin, 6) &&
    isBoundedInteger(value.appearance.cloth, 9) &&
    (value.appearance.hairStyle === undefined ||
      isBoundedInteger(value.appearance.hairStyle, STARTER_HAIR_STYLE_COUNT - 1)) &&
    (value.appearance.eyes === undefined || isBoundedInteger(value.appearance.eyes, 2)) &&
    (value.appearance.eyeColor === undefined || isBoundedInteger(value.appearance.eyeColor, 7)) &&
    (value.appearance.bodyType === undefined ||
      isBoundedInteger(value.appearance.bodyType, HARU_BODY_TYPE_COUNT - 1)) &&
    (value.appearance.faceShape === undefined || isBoundedInteger(value.appearance.faceShape, 2))
  );
}

function isStartupRetryAction(value: unknown): value is StartupRetryAction {
  if (!isRecord(value) || !SLOTS.includes(value.slot as SlotId)) return false;
  if (value.owner !== undefined && value.owner !== null && typeof value.owner !== 'string') return false;
  if (value.type === 'continue') return true;
  return value.type === 'start' && isNewGameOptions(value.options);
}

/** ページ再読込をまたぐ起動再試行だけに使う、一回限りの一時データ。 */
export function storeStartupRetryAction(action: StartupRetryAction): void {
  try {
    sessionStorage.setItem(
      STARTUP_RETRY_KEY,
      JSON.stringify({ ...action, owner: accountSession().saves?.owner ?? null }),
    );
  } catch {
    // プライベートモード等で一時保存を拒否されても、通常の起動は続ける。
  }
}

export function takeStartupRetryAction(): StartupRetryAction | undefined {
  try {
    const serialized = sessionStorage.getItem(STARTUP_RETRY_KEY);
    if (!serialized) return undefined;
    sessionStorage.removeItem(STARTUP_RETRY_KEY);
    const action = JSON.parse(serialized) as unknown;
    return isStartupRetryAction(action) ? action : undefined;
  } catch {
    return undefined;
  }
}

/** 古いチャンクを検出したときの再読込を、同じタブで一度だけ許可する。 */
export function takeStaleChunkReloadChance(): boolean {
  try {
    if (sessionStorage.getItem(STALE_CHUNK_RELOAD_KEY)) return false;
    sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, '1');
    return true;
  } catch {
    // 記録できない環境では、再読込ループを避ける方を優先する。
    return false;
  }
}

export function clearStaleChunkReloadChance(): void {
  try {
    sessionStorage.removeItem(STALE_CHUNK_RELOAD_KEY);
  } catch {
    // sessionStorage を利用できない環境では解除も不要。
  }
}

async function enqueueSlot<T>(slot: SlotId, operation: () => Promise<T>): Promise<T> {
  const previous = saveQueues.get(slot) ?? Promise.resolve();
  const result = previous.catch(() => undefined).then(operation);
  const queued = result.then(
    () => undefined,
    () => undefined,
  );
  saveQueues.set(slot, queued);
  try {
    return await result;
  } finally {
    if (saveQueues.get(slot) === queued) saveQueues.delete(slot);
  }
}

export const loadSaveMigrations = () => import('./migrations');

async function parsedState(raw: unknown, purpose: 'summary' | 'load' = 'load'): Promise<GameState | null> {
  if (!raw) return null;
  // 一覧は現行版も全項目を検証する。教材の取得と進捗の再計算は実際のロード時に行う。
  if (purpose === 'summary' && isRecord(raw) && raw.schemaVersion === SCHEMA_VERSION) {
    const parsed = gameStateSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  }
  const { migrate } = await loadSaveMigrations();
  try {
    return migrate(raw).state;
  } catch {
    return null;
  }
}

type RecoveredState = { state: GameState; recovered: boolean };

async function readSlot(
  slot: SlotId,
  mode: 'summary' | 'load' | 'import' = 'load',
): Promise<{ hasData: boolean; recovered: RecoveredState | null; error?: unknown }> {
  const read = async (storageKey: string): Promise<{ raw: unknown; error?: unknown }> => {
    try {
      return { raw: await store.getItem(storageKey) };
    } catch (error) {
      return { raw: null, error };
    }
  };
  const primary = await read(key(slot));
  const purpose = mode === 'summary' ? 'summary' : 'load';
  const current = await parsedState(primary.raw, purpose);
  if (current && mode !== 'import') return { hasData: true, recovered: { state: current, recovered: false } };

  const backup = await read(backupKey(slot));
  return {
    hasData: Boolean(primary.raw || backup.raw),
    recovered: current ? { state: current, recovered: false } : await recoverState(null, backup.raw, purpose),
    error: 'error' in primary ? primary.error : backup.error,
  };
}

export async function recoverState(
  primary: unknown,
  backup: unknown,
  purpose: 'summary' | 'load' = 'load',
): Promise<RecoveredState | null> {
  const current = await parsedState(primary, purpose);
  if (current) return { state: current, recovered: false };
  const fallback = await parsedState(backup, purpose);
  return fallback ? { state: fallback, recovered: true } : null;
}

export async function summarizeSlot(slot: SlotId, raw: unknown, backup?: unknown): Promise<SlotSummary> {
  return buildSlotSummary(slot, Boolean(raw || backup), await recoverState(raw, backup, 'summary'));
}

function buildSlotSummary(slot: SlotId, hasData: boolean, recovered: RecoveredState | null): SlotSummary {
  if (!hasData) return { slot, exists: false };
  if (recovered) {
    const { state } = recovered;
    return {
      slot,
      exists: true,
      ...(recovered.recovered ? { recovered: true } : {}),
      name: state.player.name,
      level: state.player.level,
      area: state.progress.currentArea,
      updatedAt: state.updatedAt,
      signs: state.progress.areaSigns.length,
    };
  }
  return { slot, exists: false, corrupted: true };
}

export async function save(slot: SlotId, state: GameState): Promise<void> {
  // 呼び出し元が保存待ちの間に同じオブジェクトを変更しても、保存要求時点の内容を固定する。
  const snapshot = gameStateSchema.parse({
    ...state,
    schemaVersion: SCHEMA_VERSION,
    updatedAt: Date.now(),
  });
  const account = accountSession().saves;
  if (account) {
    await account.save(slot, snapshot);
    void account.sync();
    return;
  }
  await enqueueSlot(slot, async () => {
    const current = await store.getItem(key(slot));
    if (await parsedState(current)) await store.setItem(backupKey(slot), current);
    await store.setItem(key(slot), snapshot);
  });
}

export async function load(slot: SlotId): Promise<GameState | null> {
  const account = accountSession().saves;
  if (account) return account.load(slot);
  return enqueueSlot(slot, async () => {
    const { hasData, recovered, error } = await readSlot(slot);
    if (!hasData) {
      if (error) throw error;
      return null;
    }
    if (!recovered) {
      if (error) throw error;
      throw new Error('セーブデータとバックアップの両方が壊れています');
    }
    if (recovered.recovered) await store.setItem(key(slot), recovered.state).catch(() => undefined);
    return recovered.state;
  });
}

export async function remove(slot: SlotId): Promise<void> {
  const account = accountSession().saves;
  if (account) {
    await account.save(slot, null);
    void account.sync();
    return;
  }
  return removeGuestSlot(slot);
}

export async function removeGuestSlot(slot: SlotId): Promise<void> {
  await enqueueSlot(slot, async () => {
    await Promise.all([store.removeItem(key(slot)), store.removeItem(backupKey(slot))]);
  });
}

export async function summaries(): Promise<SlotSummary[]> {
  const account = accountSession().saves;
  if (account)
    return Promise.all(
      SLOTS.map(async (slot) => ({
        ...(await summarizeSlot(slot, await account.load(slot))),
        source: 'google' as const,
      })),
    );
  return guestSummaries();
}

export async function guestSummaries(): Promise<SlotSummary[]> {
  return Promise.all(
    SLOTS.map((slot) =>
      enqueueSlot(slot, async () => {
        const { hasData, recovered, error } = await readSlot(slot, 'summary');
        const summary = buildSlotSummary(slot, hasData, recovered);
        if (!summary.exists && error) throw error;
        return summary;
      }),
    ),
  );
}

export async function importGuestSlot(slot: SlotId, allowOverwrite = false): Promise<void> {
  const account = accountSession().saves;
  if (!account) throw new Error('Not signed in');
  const { recovered, error } = await readSlot(slot, 'import');
  if (error) throw error;
  if (!recovered) throw new Error('No guest save');
  // Keep the reviewed revision: a newer cloud update must become a conflict, not be silently overwritten.
  const existing = await account.load(slot);
  if (existing && !allowOverwrite) throw new Error('Slot already occupied');
  await account.save(slot, recovered.state);
  await account.sync();
}

export async function accountDetails() {
  return accountSession().saves?.details() ?? [];
}
export async function syncAccount() {
  await accountSession().saves?.sync(true);
}
export async function resolveAccountSlot(slot: SlotId, choice: 'local' | 'cloud') {
  await accountSession().saves?.resolve(slot, choice);
}
export async function exportAccountData(): Promise<string> {
  const account = accountSession().saves;
  if (!account) throw new Error('Not signed in');
  const slots = await account.details();
  return JSON.stringify({ format: 'nihonquest-account-v1', slots }, null, 2);
}

export function initializeSaveAccount(): Promise<void> {
  return initializeAccount(localforage.createInstance({ name: 'nihonquest', storeName: 'accounts' }));
}
