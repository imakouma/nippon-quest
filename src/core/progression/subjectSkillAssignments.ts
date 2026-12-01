import shakai from '../../../content/shakai-skill-assignments.json';
import rika from '../../../content/rika-skill-assignments.json';
import math from '../../../content/math-skill-assignments.json';
import kokugo from '../../../content/kokugo-skill-assignments.json';
import eigo from '../../../content/eigo-skill-assignments.json';
import seikatsu from '../../../content/seikatsu-skill-assignments.json';
import type { Subject } from '../content/schemas';
export { subjectSkillRows } from './subjectSkillRows';

const assignments: Partial<Record<Subject, Readonly<Record<string, string>>>> = {
  shakai,
  rika,
  sansu: math,
  kokugo,
  eigo,
  seikatsu,
};

export function assignedSkillForQuestion(subject: Subject, questionId: string): string | undefined {
  return assignments[subject]?.[questionId];
}

export function assignedSkillIds(subject: Subject): ReadonlySet<string> {
  return new Set(Object.values(assignments[subject] ?? {}));
}
