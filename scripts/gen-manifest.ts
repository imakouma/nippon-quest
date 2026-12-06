/**
 * content/manifest.json を生成する。
 * ブラウザは glob できないので、どの JSON が存在するかをここで列挙しておく。
 * `pnpm dev` / `pnpm build` の前に自動実行される（predev / prebuild）。
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentKinds, type ContentKind } from '../src/core/content/schemas';
import { questionBaseSchema, type QuestionBase } from '../src/questions/contracts';
import { buildQuestionCatalog, type QuestionSourceFile } from './question-layout';
import { buildQuestionReviewIndex } from './question-review-index';
import { setDictionary, type I18nDict } from '../src/ui/i18n';

const ROOT = fileURLToPath(new URL('../content/', import.meta.url));

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (
      name.endsWith('.json') &&
      name !== 'manifest.json' &&
      name !== 'content-bundle.json' &&
      name !== 'questions-bundle.json' &&
      name !== 'question-review-index.json' &&
      name !== 'question-review-first-page.json' &&
      !/^questions-g[1-6]-bundle\.json$/.test(name)
    )
      out.push(relative(ROOT, p).split(sep).join('/'));
  }
  return out;
}

const all = walk(ROOT).sort();
const files = {} as Record<ContentKind, string[]>;
for (const [kind, def] of Object.entries(contentKinds) as [ContentKind, { glob: string }][]) {
  const g = def.glob;
  files[kind] = g.includes('*')
    ? all.filter(
        (f) => f.startsWith(g.slice(0, g.indexOf('*'))) && f.split('/').length === g.split('/').length,
      )
    : all.filter((f) => f === g);
}
// 問題ファイル：content/questions/**/*.json（_samples も含める。ゲーム側は _samples を除外できる）
const questions = all.filter((f) => f.startsWith('questions/'));
const questionIndex: Record<string, string> = {};
const questionFilesByGrade: Record<string, string[]> = {};
const isGameQuestionForGrade = (item: { grade?: unknown; subject?: unknown }, playerGrade: number) =>
  typeof item.grade === 'number' && item.grade <= playerGrade && !(item.subject === 'eigo' && item.grade < 3);
const questionSources: QuestionSourceFile[] = [];
for (const file of questions) {
  const raw = JSON.parse(readFileSync(join(ROOT, file), 'utf8')) as unknown;
  if (!Array.isArray(raw)) continue;
  for (const item of raw) {
    const id = (item as { id?: unknown })?.id;
    if (typeof id === 'string' && !(id in questionIndex)) questionIndex[id] = file;
  }
  for (let playerGrade = 1; playerGrade <= 6; playerGrade += 1)
    if (raw.some((item) => isGameQuestionForGrade(item, playerGrade)))
      (questionFilesByGrade[String(playerGrade)] ??= []).push(file);
  if (!file.startsWith('questions/_samples/')) {
    questionSources.push({ file, questions: questionBaseSchema.array().parse(raw) as QuestionBase[] });
  }
}

const manifest = {
  generatedAt: new Date().toISOString(),
  files,
  questions,
  questionIndex,
  questionFilesByGrade,
  questionCatalog: buildQuestionCatalog(questionSources),
};
writeFileSync(join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
const readEntries = (paths: string[]) =>
  Object.fromEntries(paths.map((file) => [file, JSON.parse(readFileSync(join(ROOT, file), 'utf8'))]));
// Boot only consumes manifest.files; other JSON is loaded by its owning feature.
const bundle = readEntries(['manifest.json', ...new Set(Object.values(files).flat())]);
const questionBundle = readEntries(questions);
writeFileSync(join(ROOT, 'content-bundle.json'), JSON.stringify(bundle));
writeFileSync(join(ROOT, 'questions-bundle.json'), JSON.stringify(questionBundle));
setDictionary(JSON.parse(readFileSync(join(ROOT, 'i18n/ja.json'), 'utf8')) as I18nDict);
const review = buildQuestionReviewIndex(manifest.generatedAt, questionBundle);
writeFileSync(join(ROOT, 'question-review-index.json'), JSON.stringify(review.index));
writeFileSync(join(ROOT, 'question-review-first-page.json'), JSON.stringify(review.firstPage));
for (let grade = 1; grade <= 6; grade += 1) {
  const gradeBundle = Object.fromEntries(
    Object.entries(questionBundle)
      .map(([file, entries]) => [
        file,
        (entries as { grade?: unknown; subject?: unknown }[]).filter((entry) =>
          isGameQuestionForGrade(entry, grade),
        ),
      ])
      .filter(([, entries]) => (entries as unknown[]).length > 0),
  );
  writeFileSync(join(ROOT, `questions-g${grade}-bundle.json`), JSON.stringify(gradeBundle));
}
const total = Object.values(files).reduce((n, a) => n + a.length, 0) + questions.length;
console.log(`content bundles: ${total} files (questions: ${questions.length})`);
