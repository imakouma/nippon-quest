/** 元画像と出典を残し、問題が参照する同一画像の URL だけをそろえる。 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function questionSets() {
  const root = 'content/questions';
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
      const file = join(root, name);
      const source = readFileSync(file, 'utf8');
      return { file, source, questions: JSON.parse(source) as unknown };
    });
}

function loadImage(path: string) {
  return readFileSync(join('assets', path));
}

export function duplicateQuestionImages(questions: unknown, readImage = loadImage): Map<string, string> {
  // SVGの説明が違うときは、すべての利用元で説明がimgのaltに残る場合だけ絵を共用する。
  const captions = new Map<string, string[]>();
  function collect(value: unknown, caption = ''): void {
    if (typeof value === 'string' && /^questions\/.+\.(?:svg|png|jpe?g|webp|gif|avif)$/i.test(value)) {
      if (value.includes('\\') || value.split('/').includes('..'))
        throw new Error('教材画像のパスが不正です ' + value);
      const refs = captions.get(value) ?? [];
      refs.push(caption);
      captions.set(value, refs);
    } else if (value && typeof value === 'object') {
      const row = value as Record<string, unknown>;
      for (const [key, child] of Object.entries(row)) {
        if (row.type === 'choice' && key === 'payload' && child && typeof child === 'object') {
          const payload = child as Record<string, unknown>;
          for (const [name, field] of Object.entries(payload))
            collect(
              field,
              name === 'promptImage' && typeof payload.promptSpeech === 'string' ? payload.promptSpeech : '',
            );
        } else collect(child);
      }
    }
  }
  collect(questions);
  // 表示コードから直接参照するりんごは、重複が生じた場合も残す側にする。
  const apple = 'questions/eigo/apple.png';
  const first = new Map<string, string>();
  const drawings = new Map<string, string>();
  const duplicates = new Map<string, string>();
  const needsApple = captions.delete(apple);
  const paths = [...captions.keys()].sort();
  if (needsApple) paths.unshift(apple);
  for (const path of paths) {
    const bytes = readImage(path);
    const digest = createHash('sha256').update(bytes).digest('hex');
    const original = first.get(digest);
    if (original) duplicates.set(path, original);
    else first.set(digest, path);
    if (!path.endsWith('.svg')) continue;
    const svg = bytes.toString();
    const label = svg.match(/<title>([^<]+)<\/title>/)?.[1];
    if (!label || !svg.includes('aria-label="' + label + '"')) continue;
    const drawing = svg.replace('aria-label="' + label + '"', '').replace('<title>' + label + '</title>', '');
    const shared = drawings.get(drawing);
    if (!shared) drawings.set(drawing, path);
    else if (captions.get(path)?.every((text) => text.includes(label))) duplicates.set(path, shared);
  }
  return duplicates;
}

/** 生成済みの教科データや旧版から昇格した問題の書き出しにも同じ規則を使う。 */
export function sharedQuestionImages(questions: unknown, readImage = loadImage) {
  const duplicates = duplicateQuestionImages(questions, readImage);
  return (_key: string, value: unknown) =>
    typeof value === 'string' ? (duplicates.get(value) ?? value) : value;
}

// 生成後・移行後に pnpm exec tsx scripts/dedupe-question-images.ts → pnpm gen:manifest。
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const sets = questionSets();
  const replace = sharedQuestionImages(sets.map((s) => s.questions));
  let files = 0;
  for (const { file, source, questions } of sets) {
    // 問題本文と既存の整形を保つ。参照文字列以外に変化があれば保存しない。
    const output = source.replace(/"questions\/[^"\\]*"/g, (s) =>
      JSON.stringify(replace('', s.slice(1, -1))),
    );
    if (JSON.stringify(JSON.parse(output)) !== JSON.stringify(questions, replace)) throw new Error(file);
    if (output === source) continue;
    writeFileSync(file, output);
    files++;
  }
  console.log(`教材画像の参照先を統一したファイル ${files}件`);
}
