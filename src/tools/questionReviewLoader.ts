import type { FileReader } from '../core/content/loader';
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

export async function readReviewIndex(
  read: FileReader,
  version: string,
  files: readonly string[],
  editedFiles: ReadonlySet<string>,
  loadedFiles: ReadonlyMap<string, unknown>,
): Promise<QuestionEntry[] | null> {
  if (!import.meta.env.PROD) return null;
  const index = (await read('question-review-index.json').catch(() => null)) as {
    generatedAt: string;
    rows: Record<string, [QuestionBase | null, string | null, -1?][]>;
  } | null;
  if (index?.generatedAt !== version || !files.every((file) => Array.isArray(index.rows?.[file])))
    return null;
  return files.flatMap((file) => {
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
