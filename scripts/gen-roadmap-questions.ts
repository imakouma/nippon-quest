/** Rebuild the unit completion lists from the same playable questions as the game. */
import { readFileSync, writeFileSync } from 'node:fs';
import { canonicalUnitId } from '../src/core/learning/unitAliases';
import { QuestionBank } from '../src/questions/engine/bank';

const root = new URL('../content/', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const manifest = read('manifest.json') as { questionFilesByGrade: Record<string, string[]> };
const files = [...new Set(Object.values(manifest.questionFilesByGrade).flat())];
const { bank, report } = await QuestionBank.load(files, async (file) => read(file));
if (report.skipped.length) throw new Error(JSON.stringify(report.skipped));

const math: Record<string, string[]> = {};
const otherSubjects: Record<string, string[]> = {};
for (const question of bank.all()) {
  const index = question.subject === 'sansu' ? math : otherSubjects;
  (index[canonicalUnitId(question.unit)] ??= []).push(question.id);
}
for (const [file, index] of [
  ['math-roadmap-questions.json', math],
  ['subject-roadmap-questions.json', otherSubjects],
] as const) {
  writeFileSync(new URL(file, root), JSON.stringify(index, null, 2) + '\n');
}
