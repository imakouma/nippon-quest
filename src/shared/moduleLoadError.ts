/** 起動時と3D画面の遅延読み込みで、描画前にモジュール取得が失敗した場合。 */
export function isModuleLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Unable to preload CSS for /i.test(message) ||
    /ChunkLoadError/i.test(message)
  );
}
