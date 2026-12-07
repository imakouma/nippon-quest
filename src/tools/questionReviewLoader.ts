import type { ContentManifest, FileReader } from '../core/content/loader';
import type { QuestionBase } from '../questions/contracts';
import { toEntries, type QuestionEntry } from './questionReviewEntries';

const QUESTION_FILE_CONCURRENCY = 8;
const packedReviewIndex = import.meta.env.NQ_PACKED_REVIEW_INDEX;

type ReviewIndex = {
  generatedAt: string;
  rows: Record<string, [QuestionBase | null, string | null, -1?][]>;
};

async function readPackedReviewIndex(): Promise<unknown> {
  const [buffer, { decompress }] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}content/question-review-index.zst`, { cache: 'no-cache' }).then(
      (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.arrayBuffer();
      },
    ),
    import('fzstd'),
  ]);
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decompress(new Uint8Array(buffer))));
}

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
  const readJson = () => read('question-review-index.json').catch(() => null);
  const [raw, { generatedAt, questions }] = await Promise.all([
    import.meta.env.PROD
      ? (packedReviewIndex ? readPackedReviewIndex() : readJson()).catch(() => null)
      : null,
    manifest,
  ]);
  const currentIndex = (data: unknown): data is ReviewIndex => {
    const index = data as ReviewIndex | null;
    return index?.generatedAt === generatedAt && questions.every((file) => Array.isArray(index.rows?.[file]));
  };
  const index = !currentIndex(raw) && import.meta.env.PROD && packedReviewIndex ? await readJson() : raw;
  if (!currentIndex(index)) {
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
