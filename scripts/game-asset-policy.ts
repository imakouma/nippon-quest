import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const NON_GAME_ASSET_PREFIXES = [
  'assets/cinematics/',
  'assets/sprites/',
  'assets/palette/',
  'assets/items/',
  'assets/motifs/',
  'assets/portraits/',
  'assets/treasures/',
  'assets/story/aomori/',
] as const;

const questionRoot = fileURLToPath(new URL('../content/questions/', import.meta.url));
const isImage = /\.(?:png|jpe?g|webp|svg|gif|avif)$/i;
let questionImages: Set<string> | undefined;

// サンプルも問題レビューに必要。生成済みの古いバンドルには依存しない。
function readQuestionImages(): Set<string> {
  // 数づくりは問題データの指定なしでも、りんごを表示する。
  const images = new Set(['assets/questions/eigo/apple.png']);
  function collect(value: unknown): void {
    if (typeof value === 'string' && value.startsWith('questions/') && isImage.test(value))
      images.add('assets/' + value.normalize('NFC'));
    else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  }
  for (const path of readdirSync(questionRoot, { recursive: true, encoding: 'utf8' })) {
    if (path.endsWith('.json')) collect(JSON.parse(readFileSync(join(questionRoot, path), 'utf8')));
  }
  return images;
}

export function invalidateQuestionImages(path: string): void {
  if (path.startsWith(questionRoot) && path.endsWith('.json')) questionImages = undefined;
}

/** 権利確認待ちの名所原画は非配布。寸法と配置のJSONは3D表示と判定に使う。 */
export function isHeldLandmark(path: string): boolean {
  return /(?:^|\/)assets\/field-objects\/[^/]+\/landmarks\.png$/i.test(path.replaceAll('\\', '/'));
}

/** ゲーム本体の配布・カタログ・権利監査に含める素材かを判定する。 */
export function isGameAssetPath(path: string): boolean {
  const normalized = path.split(sep).join('/').replace(/^\.\//, '');
  if (normalized.startsWith('assets/questions/') && isImage.test(normalized)) {
    questionImages ??= readQuestionImages();
    return questionImages.has(normalized.normalize('NFC'));
  }
  return (
    !isHeldLandmark(normalized) &&
    !NON_GAME_ASSET_PREFIXES.some(
      (prefix) => normalized === prefix.slice(0, -1) || normalized.startsWith(prefix),
    )
  );
}
