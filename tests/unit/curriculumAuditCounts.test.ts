import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('keeps the curriculum report in sync with the actual non-sample questions and units', () => {
  const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
  const { questions }: { questions: string[] } = read('content/manifest.json');
  const questionCount = questions
    .filter((file) => !file.startsWith('questions/_samples/'))
    .reduce((sum, file) => sum + read('content/' + file).length, 0);
  expect(read('imports/curriculum-audit.json')).toMatchObject({
    questionCount,
    unitCount: read('content/units.json').length,
  });
});
