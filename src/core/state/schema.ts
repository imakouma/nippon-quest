/**
 * セーブデータ（GameState）。子どものセーブを壊さないよう schemaVersion + マイグレーションを持つ。
 * 個人情報は一切入れない（GDD §8：ログイン不要・端末内保存）。
 */
import { z } from 'zod/v3';
import {
  HARU_BODY_TYPE_COUNT,
  BARBER_HAIR_COLOR_COUNT,
  BARBER_HAIR_STYLE_COUNT,
} from '../../shared/haruAppearance';
import {
  gradeSchema,
  idSchema,
  rubyTextSchema,
  safeNonnegativeIntegerSchema,
  safePositiveIntegerSchema,
  statsSchema,
} from '../content/schemas';
import { attemptEventSchema, conceptStateSchema } from '../learning/state';
import { battleResumeStateSchema } from './battleResume';

export const SCHEMA_VERSION = 19;

export const fieldFacingSchema = z.enum(['down', 'left', 'right', 'up']);

export const persistedFieldObjectSchema = z.object({
  map: z.string().min(1),
  tileX: safeNonnegativeIntegerSchema,
  tileY: safeNonnegativeIntegerSchema,
  facing: fieldFacingSchema,
  visible: z.boolean(),
});

const persistedFieldObjectsSchema = z.preprocess(
  (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        ([key, entry]) => key.length > 0 && persistedFieldObjectSchema.safeParse(entry).success,
      ),
    );
  },
  z.record(z.string(), persistedFieldObjectSchema),
);

export const fieldResumeSnapshotSchema = z.object({
  facing: fieldFacingSchema.default('down'),
  objects: persistedFieldObjectsSchema.default({}),
});

export const equipmentSchema = z
  .object({ weapon: idSchema, head: idSchema, chest: idSchema, legs: idSchema, feet: idSchema })
  .partial();

export const ownedMonsterSchema = z.object({
  uid: z.string(),
  monsterId: idSchema,
  nickname: z.string().max(8).optional(),
  skillMp: z.record(z.string(), safeNonnegativeIntegerSchema).optional(),
  level: safePositiveIntegerSchema,
  levelCap: safePositiveIntegerSchema,
  xp: safeNonnegativeIntegerSchema,
});

export const bagPlacementSchema = z.object({
  x: safeNonnegativeIntegerSchema,
  y: safeNonnegativeIntegerSchema,
  rotated: z.boolean().default(false),
});

export const masteryRecordSchema = z.object({
  value: z.number().min(0).max(1),
  n: safeNonnegativeIntegerSchema,
  lastAt: z.number(),
});

export const gameStateSchema = z.object({
  schemaVersion: safePositiveIntegerSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
  seed: z.string(),
  battle: battleResumeStateSchema,
  player: z.object({
    name: z.string().min(1).max(6),
    appearance: z.object({
      hair: z
        .number()
        .int()
        .min(0)
        .max(BARBER_HAIR_COLOR_COUNT - 1),
      skin: z.number().int().min(0).max(6),
      cloth: z.number().int().min(0).max(9),
      hairStyle: z
        .number()
        .int()
        .min(0)
        .max(BARBER_HAIR_STYLE_COUNT - 1)
        .default(0),
      eyes: z.number().int().min(0).max(2).default(0),
      eyeColor: z.number().int().min(0).max(7).optional(),
      bodyType: z
        .number()
        .int()
        .min(0)
        .max(HARU_BODY_TYPE_COUNT - 1)
        .optional(),
      faceShape: z.number().int().min(0).max(2).optional(),
    }),
    level: safePositiveIntegerSchema,
    levelCap: safePositiveIntegerSchema,
    xp: safeNonnegativeIntegerSchema,
    gold: safeNonnegativeIntegerSchema,
    baseStats: statsSchema,
    bonusWis: z.number().nonnegative().default(0),
    skills: z.array(idSchema),
    skillMp: z.record(z.string(), safeNonnegativeIntegerSchema).optional(),
    skillLoadout: z
      .object({ normal: z.array(idSchema).max(4), charge: z.array(idSchema).max(2) })
      .nullable()
      .default(null),
    equipment: equipmentSchema,
    hp: safeNonnegativeIntegerSchema,
    mp: safeNonnegativeIntegerSchema,
  }),
  party: z.object({
    owned: z.array(ownedMonsterSchema),
    activeUid: z.string().nullable(),
    team: z.array(z.string()).default([]).describe('バッグに配置した仲間の uid（先頭が戦闘中のオトモ）。'),
    reserve: z
      .array(z.string())
      .max(7)
      .default([])
      .describe('編成中だがバッグ外にいる控え。team と合わせて最大7体'),
    bagPlacements: z
      .record(z.string(), bagPlacementSchema)
      .default({ hero: { x: 1, y: 1, rotated: false } })
      .describe('2Dバッグ上の配置。キーは hero / mon:<uid> / eq:<slot>'),
    bagItems: z.array(idSchema).default([]).describe('バトルへ持ち込む消耗品のID（個数はinventoryで管理）'),
  }),
  inventory: z.record(idSchema, safeNonnegativeIntegerSchema),
  progress: z.object({
    currentIsland: idSchema,
    currentArea: idSchema,
    currentMap: z.string(),
    position: z.object({ x: z.number(), y: z.number() }),
    lastInn: z.object({ map: z.string(), x: z.number(), y: z.number() }).nullable(),
    areaSigns: z.array(idSchema).describe('集めた「県のしるし」'),
    islandsCleared: z.array(idSchema),
    eventsDone: z.array(idSchema),
    chestsOpened: z.array(z.string()),
    unlockedRecipes: z.array(idSchema),
    unlockedMonsters: z.array(idSchema),
    titles: z.array(rubyTextSchema),
    missions: z.record(
      idSchema,
      z.object({ status: z.enum(['accepted', 'done']), progress: safeNonnegativeIntegerSchema }),
    ),
    counters: z
      .record(z.string(), safeNonnegativeIntegerSchema)
      .describe('defeat:<id> / perfect:<subject> / collect:<id> などの集計'),
    fieldSnapshot: fieldResumeSnapshotSchema,
  }),
  dex: z.object({ monsters: z.array(idSchema), items: z.array(idSchema), motifs: z.array(z.string()) }),
  learning: z.object({
    grade: gradeSchema.describe('出題の学年設定'),
    includeLower: z.boolean().default(true),
    challengeHigher: z.boolean().default(false),
    kanjiLevel: gradeSchema.describe('漢字表示レベル'),
    mastery: z.record(z.string(), masteryRecordSchema),
    masteredRewardUnits: z.array(idSchema),
    correctedRewardQuestionIds: z.array(idSchema),
    recent: z.array(z.string()),
    mistakes: z.array(z.string()),
    mistakeDates: z.record(z.string(), safeNonnegativeIntegerSchema).optional(),
    reviewStamps: z
      .array(
        z.object({
          questionId: idSchema,
          at: safeNonnegativeIntegerSchema,
          x: z.number().finite().min(-1).max(1),
          y: z.number().finite().min(-1).max(1),
          seed: z.number().int().min(0).max(65535),
        }),
      )
      .optional(),
    pendingReviewStamps: z.array(idSchema).optional(),
    redeemedReviewCards: safeNonnegativeIntegerSchema.optional(),
    playSecondsByDate: z.record(z.string(), safeNonnegativeIntegerSchema),
    attempts: z.array(attemptEventSchema).default([]),
    conceptStates: z.record(z.string(), conceptStateSchema).default({}),
  }),
  arena: z.object({ badges: safeNonnegativeIntegerSchema, ghostParty: z.unknown().nullable() }),
  settings: z.object({
    bgmVolume: z.number().min(0).max(1),
    seVolume: z.number().min(0).max(1),
    movementKeys: z.enum(['both', 'arrows', 'wasd']).optional(),
    timeLimitScale: z.number().positive().default(1),
    practiceUnlimitedTime: z.boolean().optional(),
    movementControl: z.enum(['stick', 'dpad']).optional(),
    touchLayout: z
      .object({
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
        size: z.number().min(70).max(150),
        opacity: z.number().min(2).max(100),
      })
      .optional(),
  }),
});

export type GameState = z.infer<typeof gameStateSchema>;
export type OwnedMonster = z.infer<typeof ownedMonsterSchema>;
export type FieldResumeSnapshot = z.infer<typeof fieldResumeSnapshotSchema>;
export type PersistedFieldObject = z.infer<typeof persistedFieldObjectSchema>;
