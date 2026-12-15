import { availableReviewCards } from '../../src/core/progression/reviewStamps';
import { initialRoadmapSkills } from '../../src/core/progression/subjectRoadmap';
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { migrate } from '../../src/core/state/migrations';
import { SCHEMA_VERSION, gameStateSchema } from '../../src/core/state/schema';
import { normalizeLevelCaps } from '../../src/core/state/levelCaps';
import { summarizeSlot } from '../../src/core/state/save';
import {
  exportGameJson as exportJson,
  importGameJson as importJson,
} from '../../src/core/state/serialization';
import { recordPlayDuration, recordPlayInterval, recordPlayMinute } from '../../src/core/state/playTime';
import {
  ROADMAP_GRANDFATHERED_PREFIX,
  ROADMAP_MASTERY_SNAPSHOT_COUNTER,
  roadmapGrandfatheredUnitIds,
} from '../../src/core/state/roadmapSnapshot';

const fresh = () => createNewGame({ name: 'ハル', grade: 3 });

type LegacyV9State = {
  schemaVersion: number;
  player: {
    baseStats: { hp: number; mp: number; atk: number; def: number; spd: number; wis: number };
    hp: number;
    mp: number;
  };
};

describe('GameState', () => {
  it('セーブ復帰時に同じ問題のスタンプをカードへ二重に数えない', () => {
    const game = fresh();
    const stamps = Array.from({ length: 11 }, (_, i) => ({
      questionId: `review-${i}`,
      at: i + 1,
      x: 0,
      y: 0,
      seed: i,
    }));
    game.learning.reviewStamps = [...stamps, { ...stamps[0]!, at: 100 }];
    const restored = migrate(game).state;
    expect(restored.learning.reviewStamps).toEqual(stamps);
    expect(availableReviewCards(restored.learning)).toBe(0);
    expect(game.learning.reviewStamps).toHaveLength(12);
  });

  it('プレイ時間を加算し、変更日時を更新する', () => {
    const state = fresh();
    state.learning.playSecondsByDate['2026-10-08'] = 120;

    const next = recordPlayMinute(state, '2026-10-08', 5_000);

    expect(next.learning.playSecondsByDate['2026-10-08']).toBe(180);
    expect(next.updatedAt).toBe(5_000);
    expect(state.learning.playSecondsByDate['2026-10-08']).toBe(120);
  });

  it('画面を表示していた秒数だけを加算する', () => {
    const state = fresh();

    const next = recordPlayDuration(state, '2026-10-08', 17, 5_000);

    expect(next.learning.playSecondsByDate['2026-10-08']).toBe(17);
    expect(next.updatedAt).toBe(5_000);
  });

  it.each([
    [20, { '2026-12-02': 23 }],
    [40, { '2026-12-02': 23, '2026-12-03': 20 }],
  ])('日本時間の日付をまたぐ計測で %s 秒を日別に加算する', (seconds, expected) => {
    const state = fresh();
    state.learning.playSecondsByDate['2026-12-02'] = 3;
    const start = Date.parse('2026-12-02T14:59:40.500Z');

    const next = recordPlayInterval(state, start, seconds, start + seconds * 1_000);

    expect(next.learning.playSecondsByDate).toEqual(expected);
    expect(state.learning.playSecondsByDate).toEqual({ '2026-12-02': 3 });
  });

  it('プレイ時間の合計が安全整数を超える更新は状態を壊さない', () => {
    const state = fresh();
    state.learning.playSecondsByDate['2026-10-08'] = Number.MAX_SAFE_INTEGER;

    expect(recordPlayDuration(state, '2026-10-08', 1, 5_000)).toBe(state);
    expect(state.learning.playSecondsByDate['2026-10-08']).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('新規ゲームがスキーマを満たす', () => {
    const state = fresh();
    expect(gameStateSchema.safeParse(state).success).toBe(true);
    expect(state.progress.fieldSnapshot).toEqual({ facing: 'down', objects: {} });
    expect(state.battle).toEqual({ nextSequence: 1, finalizedThrough: 0, active: null });
    expect(state.inventory['common-renshu-no-bou']).toBe(1);
    expect(state.player.levelCap).toBe(10);
    expect(state.player.skills).toEqual([
      ...new Set([
        'sk-kazoe-giri',
        'sk-hono-no-mai',
        'sk-kotoba-asobi',
        'sk-katakana-shibari',
        ...initialRoadmapSkills,
      ]),
    ]);
    expect(state.player.skills).not.toContain('sk-kanji-giri');
    expect(state.player.skills).not.toContain('sk-bun-no-tsubasa');
    expect(state.learning.masteredRewardUnits).toEqual([]);
    expect(state.learning.correctedRewardQuestionIds).toEqual([]);
    expect(state.progress.counters[ROADMAP_MASTERY_SNAPSHOT_COUNTER]).toBe(1);
  });

  it('スキルツリー導入前の習得済み単元を一度だけ既得進捗として保存する', () => {
    const legacy = fresh();
    delete legacy.progress.counters[ROADMAP_MASTERY_SNAPSHOT_COUNTER];
    legacy.learning.mastery['sansu.g1.tashizan'] = { value: 0.9, n: 3, lastAt: 123 };

    const migrated = migrate(legacy).state;

    expect(roadmapGrandfatheredUnitIds(migrated)).toEqual(['sansu.g1.tashizan']);
    expect(migrated.progress.counters[`${ROADMAP_GRANDFATHERED_PREFIX}sansu.g1.tashizan`]).toBe(1);
    expect(migrated.learning.masteredRewardUnits).toEqual([]);
    expect(migrate(migrated).state).toEqual(migrated);
  });
  it('旧IDと現行IDに分かれた習熟を同じ単元の既得進捗として保存する', () => {
    const legacy = fresh();
    delete legacy.progress.counters[ROADMAP_MASTERY_SNAPSHOT_COUNTER];
    legacy.learning.mastery.math_1_2 = { value: 0.9, n: 2, lastAt: 100 };
    legacy.learning.mastery['sansu.g1.tashizan'] = { value: 0.9, n: 2, lastAt: 200 };

    const migrated = migrate(legacy).state;

    expect(roadmapGrandfatheredUnitIds(migrated)).toEqual(['sansu.g1.tashizan']);
    expect(migrate(migrated).state).toEqual(migrated);
  });

  it('安全整数を超える進行値をセーブデータとして受け入れない', () => {
    const state = fresh();
    state.player.gold = Number.MAX_SAFE_INTEGER + 1;
    expect(gameStateSchema.safeParse(state).success).toBe(false);
  });
  it('個人情報を持たない（名前は6文字までのニックネームのみ）', () => {
    const s = fresh();
    expect(Object.keys(s.player)).not.toContain('email');
    expect(
      gameStateSchema.safeParse({ ...s, player: { ...s.player, name: 'ながすぎるなまえ' } }).success,
    ).toBe(false);
  });
  it('エクスポート → インポートで往復できる', () => {
    const s = fresh();
    expect(importJson(exportJson(s))).toEqual(s);
  });
  it('巨大なインポートをJSON解析前に拒否する', () => {
    const oversized = `{"padding":"${'x'.repeat(5 * 1024 * 1024)}"}`;

    expect(() => importJson(oversized)).toThrow(/大きすぎ/);
  });
  it('現行バージョンはそのまま通る', () => {
    const r = migrate(fresh());
    expect(r.migratedFrom).toBeNull();
    expect(r.state.schemaVersion).toBe(SCHEMA_VERSION);
  });
  it('v13 のセーブに分けた国語技を重複なく追加する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 13;
    legacy.player.skills = ['sk-tashizan-giri', 'sk-hono-no-mai'];

    const migrated = migrate(legacy).state;

    expect(new Set(migrated.player.skills)).toEqual(
      new Set([
        'sk-tashizan-giri',
        'sk-hono-no-mai',
        'sk-kazoe-giri',
        'sk-kanji-giri',
        'sk-bun-no-tsubasa',
        'sk-kotoba-asobi',
        'sk-katakana-shibari',
        ...initialRoadmapSkills,
      ]),
    );
    expect(migrate(migrated).state.player.skills).toEqual(migrated.player.skills);
  });
  it.each(Array.from({ length: 14 }, (_, version) => version))(
    'v%d のセーブが現行 schema まで移行する',
    (version) => {
      const legacy = structuredClone(fresh()) as unknown as Record<string, unknown> & {
        progress: Record<string, unknown>;
      };
      if (version === 0) delete legacy.schemaVersion;
      else legacy.schemaVersion = version;
      if (version <= 11) delete legacy.progress.fieldSnapshot;

      const migrated = migrate(legacy);

      expect(migrated.migratedFrom).toBe(version === SCHEMA_VERSION ? null : version);
      expect(migrated.state.schemaVersion).toBe(SCHEMA_VERSION);
      expect(migrated.state.progress.fieldSnapshot).toEqual({ facing: 'down', objects: {} });
      expect(migrated.state.battle).toEqual({ nextSequence: 1, finalizedThrough: 0, active: null });
    },
  );
  it('schemaVersion のない初期形式を v0 として進行を保ったまま移行する', () => {
    const legacy = structuredClone(fresh()) as unknown as Record<string, unknown> & {
      schemaVersion?: number;
      player: {
        baseStats: Record<string, number>;
        hp: number;
        mp: number;
        levelCap?: number;
        appearance: { hairStyle?: number; eyes?: number };
      };
      party: { reserve?: unknown; bagPlacements?: unknown; bagItems?: unknown };
      progress: {
        unlockedMonsters?: unknown;
        titles?: unknown;
        fieldSnapshot?: unknown;
        eventsDone: string[];
      };
      learning: {
        attempts?: unknown;
        conceptStates?: unknown;
        masteredRewardUnits?: unknown;
        correctedRewardQuestionIds?: unknown;
      };
    };
    delete legacy.schemaVersion;
    legacy.player.baseStats = { hp: 40, mp: 10, atk: 8, def: 6, spd: 7, wis: 5 };
    legacy.player.hp = 20;
    legacy.player.mp = 5;
    delete legacy.player.levelCap;
    delete legacy.player.appearance.hairStyle;
    delete legacy.player.appearance.eyes;
    delete legacy.party.reserve;
    delete legacy.party.bagPlacements;
    delete legacy.party.bagItems;
    delete legacy.progress.unlockedMonsters;
    delete legacy.progress.titles;
    delete legacy.progress.fieldSnapshot;
    delete legacy.learning.attempts;
    delete legacy.learning.conceptStates;
    delete legacy.learning.masteredRewardUnits;
    delete legacy.learning.correctedRewardQuestionIds;
    legacy.progress.eventsDone = ['aomori-legacy-progress'];

    const migrated = migrate(legacy);

    expect(migrated.migratedFrom).toBe(0);
    expect(migrated.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.state.progress.eventsDone).toEqual(['aomori-legacy-progress']);
    expect(migrated.state.progress.fieldSnapshot).toEqual({ facing: 'down', objects: {} });
  });
  it('v11 の現在地を保ったまま安全なフィールド復帰状態を追加する', () => {
    const legacy = structuredClone(fresh()) as unknown as Record<string, unknown> & {
      progress: Record<string, unknown>;
    };
    legacy.schemaVersion = 11;
    legacy.progress.currentMap = 'aomori-town';
    legacy.progress.position = { x: 0, y: 48 };
    legacy.progress.eventsDone = ['aomori-legacy-progress'];
    delete legacy.progress.fieldSnapshot;

    const migrated = migrate(legacy);

    expect(migrated.migratedFrom).toBe(11);
    expect(migrated.state.progress).toMatchObject({
      currentMap: 'aomori-town',
      position: { x: 0, y: 48 },
      eventsDone: ['aomori-legacy-progress'],
      fieldSnapshot: { facing: 'down', objects: {} },
    });
  });
  it('v12 の進行を保ったまま空のbattle ledgerを追加する', () => {
    const legacy = structuredClone(fresh()) as unknown as Record<string, unknown> & {
      battle?: unknown;
      progress: Record<string, unknown>;
    };
    legacy.schemaVersion = 12;
    delete legacy.battle;
    legacy.progress.currentMap = 'aomori-town';
    legacy.progress.eventsDone = ['aomori-legacy-progress'];

    const migrated = migrate(legacy);

    expect(migrated.migratedFrom).toBe(12);
    expect(migrated.state.progress).toMatchObject({
      currentMap: 'aomori-town',
      eventsDone: ['aomori-legacy-progress'],
    });
    expect(migrated.state.battle).toEqual({ nextSequence: 1, finalizedThrough: 0, active: null });
  });
  it('v6 のセーブにバトル持ち込み用の空バッグを追加する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 6;
    delete (legacy.party as Partial<typeof legacy.party>).bagItems;
    const migrated = migrate(legacy);
    expect(migrated.migratedFrom).toBe(6);
    expect(migrated.state.party.bagItems).toEqual([]);
    expect(migrated.state.progress.unlockedMonsters).toEqual(['aomori-itakodori']);
  });
  it('v7 のセーブでは旧版で出現済みだったモンスターを解放したまま移行する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 7;
    delete (legacy.progress as Partial<typeof legacy.progress>).unlockedMonsters;
    const migrated = migrate(legacy);
    expect(migrated.migratedFrom).toBe(7);
    expect(migrated.state.progress.unlockedMonsters).toEqual(['aomori-itakodori']);
  });
  it('v8 の達成済み称号ミッションから称号を復元する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 8;
    legacy.progress.missions['aomori-ms-04'] = { status: 'done', progress: 0 };
    delete (legacy.progress as Partial<typeof legacy.progress>).titles;
    const migrated = migrate(legacy);
    expect(migrated.migratedFrom).toBe(8);
    expect(migrated.state.progress.titles).toEqual(['ねぶた見習[みなら]い']);
  });
  it('v9 の能力を文理能力へ移行し、現在HP・MP割合を保つ', () => {
    const source = fresh();
    source.player.equipment.weapon = 'common-renshu-no-bou';
    source.party.owned.push({
      uid: 'pal-1',
      monsterId: 'aomori-ringoron',
      level: 3,
      levelCap: 10,
      xp: 12,
    });
    source.party.activeUid = 'pal-1';
    source.party.team = ['pal-1'];
    source.learning.mastery['sansu:addition'] = { value: 0.75, n: 4, lastAt: 1234 };
    const preserved = {
      equipment: structuredClone(source.player.equipment),
      party: structuredClone(source.party),
      learning: structuredClone(source.learning),
    };
    const legacyWithoutCaps = structuredClone(source);
    delete (legacyWithoutCaps.party.owned[0] as { levelCap?: number }).levelCap;
    const legacy = legacyWithoutCaps as unknown as LegacyV9State;
    legacy.schemaVersion = 9;
    legacy.player.baseStats = {
      hp: 40,
      mp: 10,
      atk: 8,
      def: 6,
      spd: 7,
      wis: 5,
    };
    legacy.player.hp = 20;
    legacy.player.mp = 5;
    const migrated = migrate(legacy).state;
    expect(migrated.player.baseStats).toEqual({
      hp: 60,
      mp: 6,
      scienceAtk: 5,
      humanitiesAtk: 5,
      scienceDef: 4,
      humanitiesDef: 4,
      spd: 5,
      wis: 3,
    });
    expect(migrated.player.hp).toBe(30);
    expect(migrated.player.mp).toBe(3);
    expect(migrated.player.equipment).toEqual(preserved.equipment);
    expect(migrated.party).toEqual(preserved.party);
    expect(migrated.learning).toEqual(preserved.learning);
    expect(migrate(migrated).state).toEqual(migrated);
  });
  it('v10 の進行を保ったまま個体上限・学習報酬履歴・国語技を追加する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 10;
    legacy.player.skills = ['sk-tashizan-giri'];
    legacy.player.level = 37;
    legacy.player.xp = 12_345;
    legacy.player.equipment.weapon = 'common-renshu-no-bou';
    legacy.party.owned = [
      {
        uid: 'same-uid',
        monsterId: 'aomori-ringoron',
        nickname: 'リン',
        level: 12,
        levelCap: 20,
        xp: 678,
      },
    ];
    legacy.dex.monsters = ['aomori-ringoron'];
    legacy.inventory['aomori-ringo'] = 4;
    legacy.learning.mastery['sansu.g1'] = { value: 0.9, n: 8, lastAt: 123 };
    delete (legacy.player as Partial<typeof legacy.player>).levelCap;
    delete (legacy.learning as Partial<typeof legacy.learning>).masteredRewardUnits;
    delete (legacy.learning as Partial<typeof legacy.learning>).correctedRewardQuestionIds;
    delete (legacy.party.owned[0] as Partial<(typeof legacy.party.owned)[number]>).levelCap;

    const migrated = migrate(legacy);

    expect(migrated.migratedFrom).toBe(10);
    expect(migrated.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.state.player).toMatchObject({ level: 37, xp: 12_345, levelCap: 40 });
    expect(migrated.state.player.skills).toEqual(
      expect.arrayContaining([
        'sk-tashizan-giri',
        'sk-hono-no-mai',
        'sk-kanji-giri',
        'sk-bun-no-tsubasa',
        'sk-kotoba-asobi',
        'sk-katakana-shibari',
      ]),
    );
    expect(migrated.state.party.owned).toEqual([
      {
        uid: 'same-uid',
        monsterId: 'aomori-ringoron',
        nickname: 'リン',
        level: 12,
        xp: 678,
        levelCap: 20,
      },
    ]);
    expect(migrated.state.player.equipment.weapon).toBe('common-renshu-no-bou');
    expect(migrated.state.dex.monsters).toEqual(['aomori-ringoron']);
    expect(migrated.state.inventory['aomori-ringo']).toBe(4);
    expect(migrated.state.learning.mastery['sansu.g1']).toEqual({ value: 0.9, n: 8, lastAt: 123 });
    expect(migrated.state.learning.masteredRewardUnits).toEqual([]);
    expect(migrated.state.learning.correctedRewardQuestionIds).toEqual([]);
    expect(migrate(migrated.state)).toEqual({ state: migrated.state, migratedFrom: null });
  });
  it.each([11, 12])('v%d のセーブにも分けた国語技と個体上限を追加する', (schemaVersion) => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = schemaVersion;
    legacy.player.skills = ['sk-tashizan-giri', 'sk-hono-no-mai'];
    delete (legacy.player as Partial<typeof legacy.player>).levelCap;

    const migrated = migrate(legacy).state;

    expect(migrated.player.levelCap).toBe(10);
    expect(migrated.player.skills).toEqual(
      expect.arrayContaining([
        'sk-tashizan-giri',
        'sk-hono-no-mai',
        'sk-kanji-giri',
        'sk-bun-no-tsubasa',
        'sk-kotoba-asobi',
        'sk-katakana-shibari',
      ]),
    );
  });
  it('読込後の上限を現在レベルと種族初期上限の大きい方へ一度だけ正規化する', () => {
    const state = fresh();
    state.player.level = 37;
    state.player.levelCap = 40;
    state.party.owned = [
      {
        uid: 'same-uid',
        monsterId: 'aomori-ringoron',
        level: 12,
        xp: 678,
        levelCap: 20,
      },
    ];
    const monsters = new Map([['aomori-ringoron', { initialLevelCap: 40 }]]);

    const normalized = normalizeLevelCaps(state, monsters, 10);

    expect(normalized.player.levelCap).toBe(40);
    expect(normalized.party.owned[0]?.levelCap).toBe(40);
    expect(normalizeLevelCaps(normalized, monsters, 10)).toBe(normalized);
  });
  it('v2 の学習データへ履歴と概念状態を追加して移行する', () => {
    const current = fresh();
    const legacy = structuredClone(current) as unknown as {
      schemaVersion: number;
      learning: {
        attempts?: unknown;
        conceptStates?: unknown;
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
    legacy.schemaVersion = 2;
    delete legacy.learning.attempts;
    delete legacy.learning.conceptStates;
    const migrated = migrate(legacy);
    expect(migrated.migratedFrom).toBe(2);
    expect(migrated.state.learning.attempts).toEqual([]);
    expect(migrated.state.learning.conceptStates).toEqual({});
    expect(migrated.state.player.skills).toContain('sk-katakana-shibari');
  });
  it('v3 の既存セーブへ主人公専用のカタカナしばりを追加する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 3;
    legacy.player.skills = legacy.player.skills.filter((id) => id !== 'sk-katakana-shibari');
    const migrated = migrate(legacy);
    expect(migrated.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.state.player.skills).toContain('sk-katakana-shibari');
  });
  it('v3 の序盤セーブは主人公を3x3中央へ移し、未解放の装備を所持品へ戻す', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 3;
    legacy.party.bagPlacements.hero = { x: 0, y: 0, rotated: false };
    legacy.party.bagPlacements['eq:weapon'] = { x: 1, y: 0, rotated: false };
    legacy.player.equipment.weapon = 'aomori-nebuta-sword';
    const migrated = migrate(legacy).state;
    expect(migrated.party.bagPlacements.hero).toMatchObject({ x: 1, y: 1 });
    expect(migrated.party.bagPlacements['eq:weapon']).toBeUndefined();
    expect(migrated.player.equipment.weapon).toBeUndefined();
    expect(migrated.inventory['aomori-nebuta-sword']).toBe(1);
    expect(migrated.inventory['common-renshu-no-bou']).toBe(1);
  });
  it('旧セーブの3体目の仲間が中央にいる場合は主人公の配置を保つ', () => {
    const legacy = { ...fresh(), schemaVersion: 1 };
    for (const uid of ['first', 'second', 'third']) {
      legacy.party.team.push(uid);
      legacy.party.owned.push({ uid, monsterId: 'aomori-nebutan', level: 1, levelCap: 10, xp: 0 });
    }

    const migrated = migrate(legacy).state;

    expect(migrated.party.team).toEqual(['first', 'second', 'third']);
    expect(migrated.party.bagPlacements['mon:third']).toMatchObject({ x: 1, y: 1 });
    expect(migrated.party.bagPlacements.hero).toMatchObject({ x: 0, y: 0 });
  });

  it('v3 の装備返却で所持数が上限でもセーブを失わない', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 3;
    legacy.player.equipment.weapon = 'common-renshu-no-bou';
    legacy.inventory['common-renshu-no-bou'] = Number.MAX_SAFE_INTEGER;

    const migrated = migrate(legacy).state;

    expect(migrated.player.equipment.weapon).toBeUndefined();
    expect(migrated.inventory['common-renshu-no-bou']).toBe(Number.MAX_SAFE_INTEGER);
  });
  it('v4 の序盤セーブに入門装備を1回だけ追加する', () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 4;
    delete legacy.inventory['common-renshu-no-bou'];
    const migrated = migrate(legacy).state;
    expect(migrated.inventory['common-renshu-no-bou']).toBe(1);
  });
  it('新しすぎるセーブは拒否する', () => {
    expect(() => migrate({ ...fresh(), schemaVersion: SCHEMA_VERSION + 5 })).toThrow(/新しすぎる/);
  });
  it('壊れたセーブは分かるメッセージで落ちる', () => {
    const s = fresh() as Record<string, unknown>;
    delete s.progress;
    expect(() => migrate(s)).toThrow(/壊れています/);
  });
  it('スロット一覧では壊れたセーブを続行可能にしない', async () => {
    const broken = { ...fresh(), progress: undefined };
    expect(await summarizeSlot(2, broken)).toEqual({ slot: 2, exists: false, corrupted: true });
  });
  it('旧バージョンのスロット概要も移行後の値から作る', async () => {
    const legacy = structuredClone(fresh()) as ReturnType<typeof fresh> & { schemaVersion: number };
    legacy.schemaVersion = 2;
    delete (legacy.learning as Partial<typeof legacy.learning>).attempts;
    delete (legacy.learning as Partial<typeof legacy.learning>).conceptStates;
    expect(await summarizeSlot(1, legacy)).toMatchObject({ slot: 1, exists: true, name: 'ハル' });
  });
});

describe('主人公の技編成の保存移行', () => {
  it('v14の習得技と中断戦闘を保持して未初期化の編成へ移行する', () => {
    const state = fresh();
    state.schemaVersion = 14;
    state.player.skills.push('sk-shiraberu');
    const previous = [...state.player.skills];
    const migrated = migrate(state).state;
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.player.skills).toEqual(previous);
    expect(migrated.player.skillLoadout).toBeNull();
    expect(migrated.battle).toEqual(state.battle);
  });
});

it('v18の習得技にカタカナしばりを一度だけ追加し、編成を維持する', () => {
  const state = fresh();
  state.player.skills = ['sk-kazoe-giri'];
  state.player.skillLoadout = { normal: ['sk-kazoe-giri'], charge: [] };
  const migrated = migrate({ ...state, schemaVersion: 18 }).state;
  expect(migrated.player.skills.filter((id) => id === 'sk-katakana-shibari')).toHaveLength(1);
  expect(migrated.player.skillLoadout).toEqual(state.player.skillLoadout);
  expect(migrate(migrated).state.player.skills).toEqual(migrated.player.skills);
});
