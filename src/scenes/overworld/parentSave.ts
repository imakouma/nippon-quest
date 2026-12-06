import type Phaser from 'phaser';
import { ENCLAVES } from '../../core/content/enclaves';
import type { ContentIndex } from '../../core/content/loader';
import { normalizeLevelCaps } from '../../core/state/levelCaps';
import type { GameState } from '../../core/state/schema';
import type { QuestionBank } from '../../questions/engine/bank';
import { prepareResumeGame } from './fieldMapCatalog';
import { isImportedLocationValid } from './importedLocation';
import type { MapTransitionRequest } from './mapTransitionPipeline';

type Grade = GameState['learning']['grade'];

export function loadQuestionGrade(registry: Phaser.Data.DataManager, grade: Grade): Promise<QuestionBank> {
  const load = registry.get('ensureQuestionBank') as (grade: Grade) => Promise<QuestionBank>;
  return load(grade);
}

interface ImportField {
  registry: Phaser.Data.DataManager;
  content(): ContentIndex | undefined;
  switchMap(request: MapTransitionRequest, checkpoint: boolean): void;
}

/** 読み込んだセーブの出題データを準備してから、その場所へ移る。 */
export async function applyImportedGame(field: ImportField, next: GameState): Promise<void> {
  const content = field.content();
  if (!content || !isImportedLocationValid(next.progress, content.areas, ENCLAVES)) {
    throw new Error('Imported save points to an unknown location');
  }
  const normalized = normalizeLevelCaps(next, content.monsters, content.settings.levelCaps.heroInitial);
  const resume = prepareResumeGame(normalized, content.areas, ENCLAVES);
  await loadQuestionGrade(field.registry, resume.game.learning.grade);
  field.registry.remove('adventureGoal');
  field.registry.set('game', resume.game);
  field.switchMap(
    { targetMap: resume.mapKey, ...(resume.usedFallback ? { spawnName: 'spawn' } : {}), reason: 'script' },
    false,
  );
}
