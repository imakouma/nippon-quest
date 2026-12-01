import {
  recordSubjectPerfect,
  subjectRoadmapProgress,
  syncSubjectRoadmap,
  unitProgress,
} from './subjectRoadmap';
import type { GameState } from '../state/schema';
export { isMathRoadmapSkill } from './assignedSkillTraining';
export type { SkillChange as MathSkillChange } from './subjectRoadmap';

export const mathUnitProgress = (game: GameState) => unitProgress(game, 'sansu');
export const mathRoadmapProgress = (game: GameState, progress = mathUnitProgress(game)) =>
  subjectRoadmapProgress(game, 'sansu', progress);
export const syncMathRoadmap = (game: GameState) => syncSubjectRoadmap(game, 'sansu');
export const recordMathPerfect = (game: GameState, id: string) => recordSubjectPerfect(game, 'sansu', id);
