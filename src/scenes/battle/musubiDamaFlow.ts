import type { Item, Skill } from '../../core/content/schemas';
import type { ActionResult, Command } from '../../core/battle/types';
import type { Grade, QuestionBase, QuestionQuery, Subject } from '../../questions/contracts';
import { musubiDamaQuestionQuery } from './questionQueries';

const SUBJECTS: readonly Subject[] = ['kokugo', 'sansu', 'rika', 'shakai', 'seikatsu', 'eigo'];

export function selectMusubiDamaQuestion(input: {
  skillIds: readonly string[];
  skills: ReadonlyMap<string, Skill>;
  grade: Grade;
  areaId: string;
  candidates(query: QuestionQuery): readonly QuestionBase[];
}): QuestionQuery | null {
  const learned = input.skillIds.flatMap((id) => {
    const subject = input.skills.get(id)?.subject;
    return subject ? [subject] : [];
  });
  const subjects = [...new Set<Subject>([...learned, ...SUBJECTS])];
  let fallback: QuestionQuery | null = null;
  const areaTag = `prefecture:${input.areaId}`;
  for (const subject of subjects) {
    const query = musubiDamaQuestionQuery(subject, input.grade, input.areaId);
    const candidates = input.candidates(query);
    if (candidates.some((question) => question.tags?.includes(areaTag))) return query;
    if (candidates.length) fallback ??= query;
  }
  return fallback;
}

export async function prepareMusubiDamaCommand(
  item: Item,
  skillIds: readonly string[],
  skills: ReadonlyMap<string, Skill>,
  grade: Grade,
  areaId: string,
  timeLimitScale: number,
  hint: string,
  candidates: (query: QuestionQuery) => readonly QuestionBase[],
  ask: (query: QuestionQuery, title: string, subject: Subject, hint: string) => Promise<ActionResult>,
): Promise<Command | null> {
  const query = selectMusubiDamaQuestion({ skillIds, skills, grade, areaId, candidates });
  if (!query) return null;
  const result = await ask(query, item.name, query.subject, hint);
  return result.attempts > 0 ? { kind: 'item', itemId: item.id, result, timeLimitScale } : null;
}
