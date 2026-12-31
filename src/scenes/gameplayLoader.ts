import type Phaser from 'phaser';
import { watchScenePreload } from './scenePreload';

/**
 * タイトル表示に不要な大きい Scene 群を、ゲーム開始時に一度だけ読み込む。
 *
 * 開発サーバーへの要求集中を避けるため、未バンドルのときだけ直列に読む。
 * Promise は共有し、連打や複数の開始経路でも二重登録しない。
 */
let loading: Promise<void> | null = null;

export function ensureGameplayScenes(game: Phaser.Game): Promise<void> {
  if (game.scene.keys.Overworld && game.scene.keys.Battle) return Promise.resolve();
  if (loading) return loading;

  const finish =
    import.meta.env.PROD &&
    navigator.vendor === 'Apple Computer, Inc.' &&
    typeof AbortSignal.timeout === 'function'
      ? watchScenePreload(import.meta.env.BASE_URL)
      : undefined;
  loading = (async () => {
    const field = import('./entries/overworld');
    const [overworld, battle] = await Promise.all([
      field,
      import.meta.env.DEV ? field.then(() => import('./entries/battle')) : import('./entries/battle'),
    ]);
    if (!game.scene.keys.Overworld) game.scene.add('Overworld', overworld.OverworldScene, false);
    if (!game.scene.keys.Battle) game.scene.add('Battle', battle.BattleScene, false);
  })()
    .finally(finish)
    .catch((error) => {
      loading = null;
      throw error;
    });

  return loading;
}

/** 3D のコードだけ先に読み、WebGL と操作の開始はフィールドの準備完了まで待つ。 */
export function prepareResumeScenes(game: Phaser.Game) {
  return Promise.all([ensureGameplayScenes(game), import('./overworld/aomori3d')]);
}
