import {
  initialRoadmapSkills,
  isRoadmapSkill,
  roadmapSubjects,
  progressionPrefix,
} from '../progression/roadmapSkillUnlocks';
import type { Grade } from '../content/schemas';
import {
  HARU_APPEARANCE,
  HARU_BODY_TYPE_COUNT,
  STARTER_HAIR_STYLE_COUNT,
  STARTER_HAIR_COLOR_COUNT,
} from '../../shared/haruAppearance';
import { freshSeed } from '../rng';
import { SCHEMA_VERSION, type GameState } from './schema';
import { STARTER_EQUIPMENT_ID, STARTER_SKILL_IDS } from './starter';
import { AOMORI_FIRST_WILD_COUNTER } from '../progression/battleTutorial';
import { ensureRoadmapMasterySnapshot } from './roadmapSnapshot';

export interface NewGameOptions {
  name: string;
  appearance?: {
    hair: number;
    skin: number;
    cloth: number;
    hairStyle?: number;
    eyes?: number;
    eyeColor?: number;
    faceShape?: number;
    bodyType?: number;
  };
  grade: Grade;
}

export const STARTER_HERO_STATS = {
  hp: 60,
  mp: 6,
  scienceAtk: 5,
  humanitiesAtk: 5,
  scienceDef: 4,
  humanitiesDef: 4,
  spd: 5,
  wis: 3,
};

export const UNNAMED_HERO = '？？？';

export const INITIAL_FIELD_MAP = 'aomori-field';

export function createNewGame(o: NewGameOptions, now = Date.now(), heroInitialLevelCap = 10): GameState {
  const appearance = { ...HARU_APPEARANCE, ...o.appearance };
  const { bodyType } = appearance;
  if (
    bodyType !== undefined &&
    (!Number.isInteger(bodyType) || bodyType < 0 || bodyType >= HARU_BODY_TYPE_COUNT)
  ) {
    appearance.bodyType = 0;
  }
  if (appearance.hair >= STARTER_HAIR_COLOR_COUNT) appearance.hair = HARU_APPEARANCE.hair;
  if (appearance.hairStyle >= STARTER_HAIR_STYLE_COUNT) appearance.hairStyle = HARU_APPEARANCE.hairStyle;
  return ensureRoadmapMasterySnapshot({
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    seed: freshSeed(),
    battle: { nextSequence: 1, finalizedThrough: 0, active: null },
    player: {
      name: o.name,
      appearance,
      level: 1,
      levelCap: heroInitialLevelCap,
      xp: 0,
      gold: 100,
      baseStats: { ...STARTER_HERO_STATS },
      bonusWis: 0,
      skills: [
        ...new Set([
          ...STARTER_SKILL_IDS.filter((id) => !isRoadmapSkill(id) || initialRoadmapSkills.includes(id)),
          ...initialRoadmapSkills,
        ]),
      ],
      skillLoadout: null,
      equipment: {},
      hp: STARTER_HERO_STATS.hp,
      mp: STARTER_HERO_STATS.mp,
    },
    party: {
      owned: [],
      activeUid: null,
      team: [],
      reserve: [],
      bagPlacements: {
        hero: { x: 1, y: 1, rotated: false },
      },
      bagItems: [],
    },
    inventory: { [STARTER_EQUIPMENT_ID]: 1 },
    progress: {
      currentIsland: 'tohoku',
      currentArea: 'aomori',
      currentMap: INITIAL_FIELD_MAP,
      position: { x: 160, y: 160 },
      lastInn: null,
      areaSigns: [],
      islandsCleared: [],
      eventsDone: [],
      chestsOpened: [],
      unlockedRecipes: ['rc-nebuta-no-kabuto', 'rc-hiba-no-koshiate'],
      unlockedMonsters: [],
      titles: [],
      missions: {},
      counters: {
        'story.prologue': 0,
        ...(o.name === UNNAMED_HERO ? { [AOMORI_FIRST_WILD_COUNTER]: 1 } : {}),
        ...Object.fromEntries(roadmapSubjects.map((s) => [progressionPrefix(s) + '-unit-levels', 1])),
      },
      fieldSnapshot: { facing: 'down', objects: {} },
    },
    dex: { monsters: [], items: [], motifs: [] },
    learning: {
      grade: o.grade,
      includeLower: true,
      challengeHigher: false,
      kanjiLevel: o.grade,
      mastery: {},
      masteredRewardUnits: [],
      correctedRewardQuestionIds: [],
      recent: [],
      mistakes: [],
      playSecondsByDate: {},
      attempts: [],
      conceptStates: {},
    },
    arena: { badges: 0, ghostParty: null },
    settings: { bgmVolume: 0.6, seVolume: 0.8, timeLimitScale: 1 },
  });
}
