import { sep } from 'node:path';

const NON_GAME_ASSET_PREFIXES = ['assets/cinematics/', 'assets/sprites/'] as const;

/** 権利確認待ちの名所原画は非配布。寸法と配置のJSONは2D・3Dで共有する。 */
export function isHeldLandmark(path: string): boolean {
  return /(?:^|\/)assets\/field-objects\/[^/]+\/landmarks\.png$/i.test(path.replaceAll('\\', '/'));
}

/** ゲーム本体の配布・カタログ・権利監査に含める素材かを判定する。 */
export function isGameAssetPath(path: string): boolean {
  const normalized = path.split(sep).join('/').replace(/^\.\//, '');
  return (
    !isHeldLandmark(normalized) &&
    !NON_GAME_ASSET_PREFIXES.some(
      (prefix) => normalized === prefix.slice(0, -1) || normalized.startsWith(prefix),
    )
  );
}
