import { migrateMathSkillStages } from './migrateMathSkillStages';
import { roadmapSubjects, syncSubjectRoadmap } from '../progression/subjectRoadmap';
/**
 * セーブデータのマイグレーション。
 * 仕様変更でスキーマを変えるときは、必ずここに v(n) → v(n+1) を足す。子どものセーブを壊さない。
 */
import {
  SCHEMA_VERSION,
  bagPlacementSchema,
  fieldFacingSchema,
  gameStateSchema,
  type GameState,
} from './schema';
import { KATAKANA_SHIBARI_ID, STARTER_EQUIPMENT_ID, STARTER_SKILL_IDS } from './starter';
import { addProgressValue } from '../../shared/safeInteger';
import { provisionalLevelCap } from '../progression/levelCap';
import { ensureRoadmapMasterySnapshot } from './roadmapSnapshot';

type Migration = (s: Record<string, unknown>) => Record<string, unknown>;

// v7 までは解放条件を抽選へ反映しておらず、イタコドリは最初から出現していた。
// アップデートで既存プレイヤーの出現候補を減らさないため、旧セーブでは解放済みとして引き継ぐ。
const LEGACY_UNLOCKED_MONSTERS = ['aomori-itakodori'];
const NEBUTA_APPRENTICE_TITLE = 'ねぶた見習[みなら]い';

/** index = 移行元バージョン。migrations[1] は v1 → v2 */
const migrations: Record<number, Migration> = {
  0: (s) => ({ ...s, schemaVersion: 1 }),
  1: (s) => {
    const party = (s.party ?? {}) as Record<string, unknown>;
    const team = Array.isArray(party.team) ? (party.team as string[]) : [];
    const placements: Record<string, { x: number; y: number; rotated: boolean }> = {
      hero: { x: 0, y: 0, rotated: false },
    };
    // 古い一次元バッグは、2x2へ入る分を左上から自動配置。残りは控えへ移す。
    const cells: Array<[number, number]> = [
      [1, 0],
      [0, 1],
      [1, 1],
    ];
    const placed = team.slice(0, cells.length);
    placed.forEach((uid, i) => {
      const [x, y] = cells[i]!;
      placements[`mon:${uid}`] = { x, y, rotated: false };
    });
    return {
      ...s,
      schemaVersion: 2,
      party: {
        ...party,
        team: placed,
        reserve: team.slice(cells.length, 7),
        bagPlacements: placements,
      },
    };
  },
  2: (s) => {
    const learning = (s.learning ?? {}) as Record<string, unknown>;
    return {
      ...s,
      schemaVersion: 3,
      learning: {
        ...learning,
        attempts: Array.isArray(learning.attempts) ? learning.attempts : [],
        conceptStates:
          learning.conceptStates && typeof learning.conceptStates === 'object' ? learning.conceptStates : {},
      },
    };
  },
  3: (s) => {
    const progress = (s.progress ?? {}) as Record<string, unknown>;
    const party = (s.party ?? {}) as Record<string, unknown>;
    const player = (s.player ?? {}) as Record<string, unknown>;
    const placements = { ...((party.bagPlacements ?? {}) as Record<string, unknown>) };
    const cleared = Array.isArray(progress.islandsCleared) && progress.islandsCleared.includes('tohoku');
    const equipment = { ...((player.equipment ?? {}) as Record<string, string>) };
    const inventory = { ...((s.inventory ?? {}) as Record<string, number>) };
    if (!cleared) {
      for (const [slot, id] of Object.entries(equipment)) {
        inventory[id] = addProgressValue(inventory[id] ?? 0, 1);
        delete placements[`eq:${slot}`];
      }
      for (const slot of Object.keys(equipment)) delete equipment[slot];
    }
    const centerOccupied = Object.entries(placements).some(([key, value]) => {
      if (key === 'hero') return false;
      const position = bagPlacementSchema.safeParse(value);
      return position.success && position.data.x === 1 && position.data.y === 1;
    });
    if (!centerOccupied) placements.hero = { x: 1, y: 1, rotated: false };
    return {
      ...s,
      schemaVersion: 4,
      inventory,
      player: { ...player, equipment },
      party: { ...party, bagPlacements: placements },
    };
  },
  4: (s) => {
    const progress = (s.progress ?? {}) as Record<string, unknown>;
    const player = (s.player ?? {}) as Record<string, unknown>;
    const equipment = (player.equipment ?? {}) as Record<string, string>;
    const inventory = { ...((s.inventory ?? {}) as Record<string, number>) };
    const cleared = Array.isArray(progress.islandsCleared) && progress.islandsCleared.includes('tohoku');
    if (!cleared && equipment.weapon !== STARTER_EQUIPMENT_ID && !inventory[STARTER_EQUIPMENT_ID]) {
      inventory[STARTER_EQUIPMENT_ID] = 1;
    }
    return { ...s, schemaVersion: 5, inventory };
  },
  5: (s) => {
    const player = (s.player ?? {}) as Record<string, unknown>;
    const appearance = (player.appearance ?? {}) as Record<string, unknown>;
    return {
      ...s,
      schemaVersion: 6,
      player: { ...player, appearance: { hairStyle: 0, eyes: 0, ...appearance } },
    };
  },
  6: (s) => {
    const party = (s.party ?? {}) as Record<string, unknown>;
    return { ...s, schemaVersion: 7, party: { ...party, bagItems: [] } };
  },
  7: (s) => {
    const progress = (s.progress ?? {}) as Record<string, unknown>;
    return {
      ...s,
      schemaVersion: 8,
      progress: { ...progress, unlockedMonsters: LEGACY_UNLOCKED_MONSTERS },
    };
  },
  8: (s) => {
    const progress = (s.progress ?? {}) as Record<string, unknown>;
    const missions = (progress.missions ?? {}) as Record<string, { status?: unknown }>;
    const titles = missions['aomori-ms-04']?.status === 'done' ? [NEBUTA_APPRENTICE_TITLE] : [];
    return { ...s, schemaVersion: 9, progress: { ...progress, titles } };
  },
  9: (s) => {
    const player = (s.player ?? {}) as Record<string, unknown>;
    const old = (player.baseStats ?? {}) as Record<string, number>;
    if (old.scienceAtk !== undefined) return { ...s, schemaVersion: 10 };
    const oldMaxHp = Math.max(1, old.hp ?? 40);
    const oldMaxMp = Math.max(1, old.mp ?? 10);
    const hp = Math.round((old.hp ?? 40) * 0.6);
    const mp = Math.round((old.mp ?? 10) * 0.6);
    const attack = Math.max(1, Math.round((old.atk ?? 8) * 0.625));
    const defense = Math.max(1, Math.round((old.def ?? 6) * (2 / 3)));
    const baseStats = {
      hp,
      mp,
      scienceAtk: attack,
      humanitiesAtk: attack,
      scienceDef: defense,
      humanitiesDef: defense,
      spd: Math.max(1, Math.round((old.spd ?? 7) * (5 / 7))),
      wis: Math.max(0, Math.round((old.wis ?? 5) * 0.6)),
    };
    return {
      ...s,
      schemaVersion: 10,
      player: {
        ...player,
        baseStats,
        hp: Math.max(1, Math.min(hp, Math.round(((player.hp as number) / oldMaxHp) * hp))),
        mp: Math.max(0, Math.min(mp, Math.round(((player.mp as number) / oldMaxMp) * mp))),
      },
    };
  },
  10: (s) => {
    const player = (s.player ?? {}) as Record<string, unknown>;
    const party = (s.party ?? {}) as Record<string, unknown>;
    const learning = (s.learning ?? {}) as Record<string, unknown>;
    const owned = Array.isArray(party.owned)
      ? party.owned.map((value) => {
          const monster = value as Record<string, unknown>;
          return {
            ...monster,
            levelCap: provisionalLevelCap(Number(monster.level) || 1, 100),
          };
        })
      : [];
    return {
      ...s,
      schemaVersion: 11,
      player: {
        ...player,
        levelCap: provisionalLevelCap(Number(player.level) || 1, 200),
      },
      party: { ...party, owned },
      learning: {
        ...learning,
        masteredRewardUnits: [],
        correctedRewardQuestionIds: [],
      },
    };
  },
  11: (s) => {
    const progress = (s.progress ?? {}) as Record<string, unknown>;
    const previous = (progress.fieldSnapshot ?? {}) as Record<string, unknown>;
    const facing = fieldFacingSchema.safeParse(previous.facing);
    return {
      ...s,
      schemaVersion: 12,
      progress: {
        ...progress,
        fieldSnapshot: {
          facing: facing.success ? facing.data : 'down',
          objects: previous.objects ?? {},
        },
      },
    };
  },
  12: (s) => ({
    ...s,
    schemaVersion: 13,
    battle: { nextSequence: 1, finalizedThrough: 0, active: null },
  }),
  13: (s) => {
    const player = (s.player ?? {}) as Record<string, unknown>;
    const skills = Array.isArray(player.skills) ? [...player.skills] : [];
    for (const skillId of STARTER_SKILL_IDS) {
      if (!skills.includes(skillId)) skills.push(skillId);
    }
    return { ...s, schemaVersion: 14, player: { ...player, skills } };
  },
  14: (s) => ({
    ...s,
    schemaVersion: 15,
    player: { ...((s.player ?? {}) as Record<string, unknown>), skillLoadout: null },
  }),
  15: (s) => {
    const player = s.player as GameState['player'];
    const battle = s.battle as GameState['battle'];
    const scaleHp = (hp: number) => Math.round(hp * 2.5);
    const active = battle?.active ? structuredClone(battle.active) : null;
    if (active) {
      const hero = active.battleState.ally.hero;
      hero.hp = scaleHp(hero.hp);
      hero.stats.hp = scaleHp(hero.stats.hp);
    }
    return {
      ...s,
      schemaVersion: 16,
      player: {
        ...player,
        hp: scaleHp(player.hp),
        baseStats: { ...player.baseStats, hp: scaleHp(player.baseStats.hp) },
      },
      battle: { ...battle, active },
    };
  },
  16: (s) => ({ ...s, schemaVersion: 17 }),
  17: (s) => ({ ...s, schemaVersion: 18 }),
  18: (s) => ({ ...s, schemaVersion: 19 }),
};

export interface MigrateResult {
  state: GameState;
  migratedFrom: number | null;
}

export function migrate(raw: unknown): MigrateResult {
  const obj = raw as Record<string, unknown>;
  const from = typeof obj?.schemaVersion === 'number' ? obj.schemaVersion : 0;
  if (from > SCHEMA_VERSION)
    throw new Error(`新しすぎるセーブデータです（v${from}）。アプリを更新してください。`);
  let cur = obj;
  for (let v = from; v < SCHEMA_VERSION; v++) {
    const m = migrations[v];
    if (!m) throw new Error(`v${v} → v${v + 1} のマイグレーションがありません`);
    cur = m(cur);
  }
  if (from < 13) {
    const player = cur.player as GameState['player'];
    if (player.levelCap === undefined) {
      cur = { ...cur, player: { ...player, levelCap: provisionalLevelCap(player.level, 200) } };
    }
  }
  const parsed = gameStateSchema.safeParse(cur);
  if (!parsed.success)
    throw new Error(
      `セーブデータが壊れています: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`,
    );
  if (from < 18) migrateMathSkillStages(parsed.data);
  if (from < 19 && !parsed.data.player.skills.includes(KATAKANA_SHIBARI_ID)) {
    parsed.data.player.skills.push(KATAKANA_SHIBARI_ID);
  }
  const learning = parsed.data.learning;
  if (learning.reviewStamps) {
    const stamped = new Set<string>();
    learning.reviewStamps = learning.reviewStamps.filter(({ questionId }) => {
      if (stamped.has(questionId)) return false;
      stamped.add(questionId);
      return true;
    });
  }
  for (const subject of roadmapSubjects) syncSubjectRoadmap(parsed.data, subject);
  return {
    state: ensureRoadmapMasterySnapshot(parsed.data),
    migratedFrom: from === SCHEMA_VERSION ? null : from,
  };
}
