import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import assignments from '../../content/shakai-skill-assignments.json';
import { loadContent } from '../../src/core/content/loader';
import { battleQuestionQuery } from '../../src/scenes/battle/questionQuery';
import { QuestionBank } from '../../src/questions/engine/bank';
import { filterCandidates } from '../../src/questions/engine/pick';
import type { QuestionBase } from '../../src/questions/contracts';

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : path.endsWith('.json') ? [path] : [];
  });
}

describe('社会の全問題の出題経路', () => {
  it('実際の読み込みと技の絞り込みを通して、割当済みの各問題に到達できる', async () => {
    const paths = files('content/questions/shakai');
    const questions = paths.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')) as QuestionBase[]);
    const table: Readonly<Record<string, string>> = assignments;
    const keys = [
      ...readFileSync('content/shakai-skill-assignments.json', 'utf8').matchAll(/^ {2}"([^"]+)":/gm),
    ].map((match) => match[1]);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
    expect(Object.keys(table).sort()).toEqual(questions.map((question) => question.id).sort());
    const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
    const { bank, report } = await QuestionBank.load(paths, async (path) =>
      JSON.parse(readFileSync(path, 'utf8')),
    );
    expect(report).toEqual({ loaded: questions.length, omitted: 0, quarantined: 0, skipped: [] });
    for (const question of questions) {
      const skill = content.skills.get(table[question.id] ?? '');
      expect(skill, question.id).toBeDefined();
      expect(skill!.subject, question.id).toBe('shakai');
      expect(skill!.gradeRange, question.id).toEqual([question.grade, question.grade]);
      const candidates = filterCandidates(bank, battleQuestionQuery(skill!, false, question.grade, bank));
      expect(
        candidates.some((candidate) => candidate.id === question.id),
        question.id,
      ).toBe(true);
    }
  });

  it('江戸時代の出来事を江戸の技に割り当てる', () => {
    const table: Readonly<Record<string, string>> = assignments;
    expect(table['legacy.shakai.g6.soc-6-8.5a808276fb1f']).toBe('sk-shakai-g6-edo');
    expect(table['legacy.shakai.g6.soc-6-8.5fa4539f7d2b']).toBe('sk-shakai-g6-edo');
  });
});
