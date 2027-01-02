import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = vi.hoisted(() => new Map<string, unknown>());
const controls = vi.hoisted(() => ({
  backupGetGate: null as Promise<void> | null,
  getFailureKey: null as string | null,
  getKeys: [] as string[],
  removeGate: null as Promise<void> | null,
  removeCalls: 0,
  setFailureKey: null as string | null,
}));

vi.mock('localforage', () => ({
  default: {
    createInstance: () => ({
      getItem: async (key: string) => {
        controls.getKeys.push(key);
        if (controls.getFailureKey === key || controls.getFailureKey === '*') throw new Error('read failed');
        const value = storage.get(key) ?? null;
        if (key === 'backup:2') await controls.backupGetGate;
        return structuredClone(value);
      },
      setItem: async (key: string, value: unknown) => {
        if (controls.setFailureKey === key) throw new Error('storage full');
        storage.set(key, structuredClone(value));
        return value;
      },
      removeItem: async (key: string) => {
        controls.removeCalls += 1;
        await controls.removeGate;
        storage.delete(key);
      },
    }),
  },
}));

import { createNewGame } from '../../src/core/state/newGame';
import { load, remove, save, summaries } from '../../src/core/state/save';
import * as migrations from '../../src/core/state/migrations';
import { SCHEMA_VERSION, type GameState } from '../../src/core/state/schema';
import { beginBattleResume } from '../../src/core/state/battleResume';
import { createBattle } from '../../src/core/battle/engine';
import { makeMonster } from '../../src/core/battle/factory';
import { partyFromGameState } from '../../src/core/battle/setup';
import { createRng } from '../../src/core/rng';
import { content } from './helpers';

const fresh = (gold: number) => {
  const state = createNewGame({ name: 'ハル', grade: 3 });
  state.player.gold = gold;
  return state;
};

beforeEach(() => {
  storage.clear();
  controls.backupGetGate = null;
  controls.getFailureKey = null;
  controls.getKeys.length = 0;
  controls.removeGate = null;
  controls.removeCalls = 0;
  controls.setFailureKey = null;
});

describe('セーブ永続化', () => {
  it('現行の一覧は予備も含めて移行を待たず、再開時にだけ進捗を同期する', async () => {
    const current = fresh(20);
    storage.set('save:1', current);
    storage.set('save:2', { ...current, battle: false });
    storage.set('backup:2', fresh(10));
    storage.set('save:3', { ...current, progress: null });
    const migrate = vi.spyOn(migrations, 'migrate');
    try {
      expect(await summaries()).toMatchObject([
        { slot: 1, exists: true, name: 'ハル' },
        { slot: 2, exists: true, recovered: true },
        { slot: 3, exists: false, corrupted: true },
      ]);
      expect(migrate).not.toHaveBeenCalled();
      expect((await load(1))?.player.gold).toBe(20);
      expect(migrate).toHaveBeenCalledWith(current);
    } finally {
      migrate.mockRestore();
    }
  });

  it('旧版を一覧に表示し、未来版は現行の形式に見えても続行させない', async () => {
    const state = fresh(10);
    storage.set('save:1', { ...state, schemaVersion: 12, battle: undefined });
    storage.set('save:2', { ...state, schemaVersion: state.schemaVersion + 1 });
    expect(await summaries()).toMatchObject([
      { slot: 1, exists: true, name: 'ハル' },
      { slot: 2, exists: false, corrupted: true },
      { slot: 3, exists: false },
    ]);
  });

  it('床屋限定の髪型と色をすべて保存でき、ほかの見た目もそのまま読み込める', async () => {
    const state = fresh(10);
    for (let i = 0; i < 4; i++) {
      const appearance = {
        bodyType: i,
        hairStyle: 4 + i,
        hair: 8 + i,
        eyes: 2,
        eyeColor: 5,
        skin: 4,
        faceShape: 1,
        cloth: 7,
      };
      state.player.appearance = appearance;
      await save(1, state);
      expect((await load(1))?.player.appearance).toEqual(appearance);
    }
  });

  it('体型を選ぶ前の冒険も元の姿で読み込める', async () => {
    const state = fresh(10);
    delete state.player.appearance.bodyType;
    await save(1, state);
    expect((await load(1))?.player.appearance).toEqual(state.player.appearance);
  });

  it.each([-1, 1.5, 4])('範囲外の体型 %s は従来の体型に戻す', (bodyType) => {
    const appearance = { hair: 0, skin: 1, cloth: 2, bodyType };
    const state = createNewGame({ name: 'ハル', grade: 1, appearance });
    expect(state.player.appearance.bodyType).toBe(0);
  });

  it('新しい冒険では床屋限定の髪を直接指定しても初期の髪になり、ほかの項目は残る', () => {
    const appearance = { hairStyle: 4, hair: 8, eyes: 1, eyeColor: 7, skin: 3, faceShape: 2, cloth: 4 };
    const state = createNewGame({ name: 'ハル', grade: 1, appearance });
    expect(state.player.appearance).toEqual({ ...appearance, hair: 1, hairStyle: 0 });
  });

  it('進行中のbattle snapshotとledgerを保存・読み込みでround-tripする', async () => {
    const c = await content();
    const state = fresh(10);
    state.seed = 'persistence-seed';
    const enemy = c.monsters.get('aomori-nebutan')!;
    const battleState = createBattle(
      {
        ally: partyFromGameState(state, c),
        enemy: makeMonster(enemy, 2, 'enemy'),
        seed: 'battle-seed',
      },
      {
        settings: c.settings,
        elements: c.elements,
        skills: c.skills,
        items: c.items,
        monsters: c.monsters,
      },
    );
    const questionRng = createRng('question-seed');
    const started = beginBattleResume(state, {
      launch: {
        enemyId: enemy.id,
        level: 2,
        zone: 'field',
        encounterId: 'temporary',
        encounterSource: { type: 'random' },
      },
      battleState,
      questionSeed: 'question-seed',
      questionRngState: questionRng.state(),
      perfectBySubject: {},
    });

    await save(1, started.state);

    expect((await load(1))?.battle).toEqual(started.state.battle);
  });

  it('向きと opt-in object を保存・読み込みで round-trip する', async () => {
    const state = fresh(10);
    state.progress.fieldSnapshot = {
      facing: 'right',
      objects: {
        'aomori-field:test-object': {
          map: 'aomori-field',
          tileX: 0,
          tileY: 0,
          facing: 'left',
          visible: false,
        },
      },
    };

    await save(1, state);

    expect((await load(1))?.progress.fieldSnapshot).toEqual(state.progress.fieldSnapshot);
  });

  it.each([11, SCHEMA_VERSION])(
    'v%d の復帰時に不正な物体だけを除き、主人公の向き・正常な物体・進行を保つ',
    async (schemaVersion) => {
      const state = fresh(10);
      const crate = { map: 'aomori-field', tileX: 0, tileY: 7, facing: 'up', visible: false };
      storage.set('save:1', {
        ...state,
        schemaVersion,
        progress: {
          ...state.progress,
          eventsDone: ['aomori.nebuta'],
          fieldSnapshot: {
            facing: 'left',
            objects: {
              'aomori-field:test-crate': crate,
              'aomori-field:broken': { ...crate, tileX: 1.5 },
              'aomori-field:unknown': { ...crate, facing: 'sideways' },
            },
          },
        },
      });

      const restored = await load(1);
      expect(restored?.progress.eventsDone).toEqual(['aomori.nebuta']);
      expect(restored?.progress.fieldSnapshot).toEqual({
        facing: 'left',
        objects: { 'aomori-field:test-crate': crate },
      });
    },
  );

  it('並行保存を呼び出し順に直列化し、直前の正常状態をバックアップする', async () => {
    await save(1, fresh(10));
    await Promise.all([save(1, fresh(20)), save(1, fresh(30))]);

    expect((storage.get('save:1') as GameState).player.gold).toBe(30);
    expect((storage.get('backup:1') as GameState).player.gold).toBe(20);
  });

  it('保存待ちの間に呼び出し元が状態を変更しても、要求時点の内容を保存する', async () => {
    const state = fresh(40);
    const pending = save(1, state);
    state.player.gold = 999;
    await pending;
    expect((storage.get('save:1') as GameState).player.gold).toBe(40);
  });

  it('正常な主データの読み込みと一覧表示ではバックアップを参照しない', async () => {
    await save(2, fresh(10));
    await save(2, fresh(20));
    controls.getKeys.length = 0;

    await expect(load(2)).resolves.toMatchObject({ player: { gold: 20 } });
    expect(controls.getKeys).toEqual(['save:2']);
    controls.getKeys.length = 0;
    expect((await summaries()).find((slot) => slot.slot === 2)).toMatchObject({ exists: true });
    expect(controls.getKeys.filter((key) => key.endsWith(':2'))).toEqual(['save:2']);
  });

  it('主データ破損時はバックアップを読み込み、主データも自己修復する', async () => {
    await save(2, fresh(10));
    await save(2, fresh(20));
    storage.set('save:2', { broken: true });

    const recovered = await load(2);
    expect(recovered?.player.gold).toBe(10);
    expect((storage.get('save:2') as GameState).player.gold).toBe(10);
    expect((await summaries()).find((slot) => slot.slot === 2)).toMatchObject({
      exists: true,
      name: 'ハル',
    });
  });

  it('バックアップを読めたら、自己修復の書き込み失敗でもゲームを続けられる', async () => {
    await save(2, fresh(10));
    await save(2, fresh(20));
    storage.set('save:2', { broken: true });
    controls.setFailureKey = 'save:2';

    await expect(load(2)).resolves.toMatchObject({ player: { gold: 10 } });
    expect(storage.get('save:2')).toEqual({ broken: true });
  });

  it('バックアップの読み込みだけが失敗しても、正常な主データで続けられる', async () => {
    await save(2, fresh(10));
    controls.getFailureKey = 'backup:2';

    await expect(load(2)).resolves.toMatchObject({ player: { gold: 10 } });
  });

  it('主データの読み込みだけが失敗しても、正常なバックアップで復旧できる', async () => {
    await save(2, fresh(10));
    await save(2, fresh(20));
    controls.getFailureKey = 'save:2';

    await expect(load(2)).resolves.toMatchObject({ player: { gold: 10 } });
  });

  it('主データとバックアップの両方を読めない場合は、空スロット扱いにしない', async () => {
    controls.getFailureKey = '*';

    await expect(load(2)).rejects.toThrow('read failed');
  });

  it('バックアップ復旧中の新しい保存を、古い状態で上書きしない', async () => {
    await save(2, fresh(10));
    await save(2, fresh(20));
    storage.set('save:2', { broken: true });
    let release = () => {};
    controls.backupGetGate = new Promise<void>((resolve) => {
      release = () => resolve();
    });

    const loading = load(2);
    await vi.waitFor(() => expect(controls.getKeys.at(-1)).toBe('backup:2'));
    const saving = save(2, fresh(30));
    release();
    await Promise.all([loading, saving]);

    expect((storage.get('save:2') as GameState).player.gold).toBe(30);
  });

  it('不正な状態は保存せず、正常な主データとバックアップを残す', async () => {
    await save(3, fresh(10));
    const invalid = { ...fresh(99), progress: undefined } as unknown as GameState;
    await expect(save(3, invalid)).rejects.toThrow();
    expect((storage.get('save:3') as GameState).player.gold).toBe(10);
    expect(storage.has('backup:3')).toBe(false);
  });

  it('書き込み失敗は呼び出し元へ返し、キューを詰まらせず次の保存を再試行できる', async () => {
    controls.setFailureKey = 'save:3';
    await expect(save(3, fresh(10))).rejects.toThrow('storage full');

    controls.setFailureKey = null;
    await expect(save(3, fresh(20))).resolves.toBeUndefined();
    expect((storage.get('save:3') as GameState).player.gold).toBe(20);
  });

  it('スロット削除時は主データとバックアップを両方消す', async () => {
    await save(1, fresh(10));
    await save(1, fresh(20));
    await remove(1);
    expect(storage.has('save:1')).toBe(false);
    expect(storage.has('backup:1')).toBe(false);
  });

  it('削除中に新しい保存が要求された場合は、新しい状態を削除後に保存する', async () => {
    await save(1, fresh(10));
    let release = () => {};
    controls.removeGate = new Promise<void>((resolve) => {
      release = () => resolve();
    });

    const removing = remove(1);
    await vi.waitFor(() => expect(controls.removeCalls).toBe(2));
    const saving = save(1, fresh(30));
    release();
    await Promise.all([removing, saving]);

    expect((storage.get('save:1') as GameState).player.gold).toBe(30);
  });
});
