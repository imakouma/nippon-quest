import type { ContentManifest, FileReader } from '../core/content/loader';
import type { QuestionBase } from '../questions/contracts';
import { toEntries, type QuestionEntry } from './questionReviewEntries';

const QUESTION_FILE_CONCURRENCY = 8;

export async function readQuestionFiles(files: readonly string[], readFile: FileReader) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(QUESTION_FILE_CONCURRENCY, files.length) }, async () => {
      while (next < files.length) {
        const index = next++;
        const file = files[index]!;
        await readFile(file);
      }
    }),
  );
}

export async function readReviewEntries(
  read: FileReader,
  manifest: Promise<ContentManifest>,
  editedFiles: ReadonlySet<string>,
  loadedFiles: ReadonlyMap<string, unknown>,
  readFile: (file: string, reader?: FileReader) => Promise<unknown>,
): Promise<QuestionEntry[]> {
  const [raw, { generatedAt, questions }] = await Promise.all([
    import.meta.env.PROD ? read('question-review-index.json').catch(() => null) : null,
    manifest,
  ]);
  const index = raw as {
    generatedAt: string;
    rows: Record<string, [QuestionBase | null, string | null, -1?][]>;
  } | null;
  if (index?.generatedAt !== generatedAt || !questions.every((file) => Array.isArray(index.rows?.[file]))) {
    const bundle = import.meta.env.PROD
      ? ((await read('questions-bundle.json').catch(() => null)) as Record<string, unknown> | null)
      : null;
    const reader: FileReader = (file) =>
      Array.isArray(bundle?.[file]) ? Promise.resolve(bundle[file]) : read(file);
    await readQuestionFiles(questions, (file) => readFile(file, reader));
    return toEntries(questions.map((file) => ({ file, raw: loadedFiles.get(file) })));
  }
  return questions.flatMap((file) => {
    if (editedFiles.has(file)) return toEntries([{ file, raw: loadedFiles.get(file) }]);
    return index.rows[file]!.map(([q, problem, invalidIndex], offset) => {
      const index = invalidIndex ?? offset;
      return { key: `${file}#${index}`, file, index, q, problem };
    });
  });
}

export async function readFirstPage(read: FileReader, version: string) {
  if (!import.meta.env.PROD) return null;
  const page = (await read('question-review-first-page.json').catch(() => null)) as {
    generatedAt: string;
    rows: Omit<QuestionEntry, 'key'>[];
    total: number;
  } | null;
  if (page?.generatedAt !== version || !Array.isArray(page.rows)) return null;
  return {
    rows: page.rows.map((row) => ({ ...row, key: `${row.file}#${row.index}` })),
    total: page.total,
  };
}
