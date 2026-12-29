import { linuxWebGL } from './tests/e2e/linuxWebGL';
import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

// CI/コンテナに同梱済みの Chromium があればそれを使う（playwright install 不要）
const preinstalled = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => existsSync(p));
// 開発用 preview と共有すると、別タスクの終了・再ビルドでE2E中に接続が切れる。
const port = Number(process.env.E2E_PORT ?? 4175);
const useDevServer = process.env.E2E_USE_DEV_SERVER === '1';

export default defineConfig({
  testDir: 'tests/e2e',
  testIgnore: ['question-mobile.spec.ts', 'game-mobile.spec.ts'],
  timeout: 30_000,
  // CI のソフトウェア描画では初回の3Dフレームが既定の5秒を超える。テスト全体の制限は維持する。
  ...(linuxWebGL.headless === false ? { expect: { timeout: 15_000 } } : {}),
  // Phaser/WebGL と4,000問超のJSONを複数ブラウザで同時に初期化すると、
  // CI の小さいCPUでは正常な画面までタイムアウトする。ゲームE2Eは直列で再現性を優先する。
  workers: 1,
  // CI ではログを取りに行けなくても失敗したテストが分かるよう、チェックの注釈にも出す。
  reporter: process.env.CI ? [['github'], ['line']] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 960, height: 540 },
    // Network failure tests must observe the real request instead of a service-worker cache hit.
    serviceWorkers: 'block',
    // macOS の headless shell では WebGL 2 のコンテキストが作れない場合がある。
    ...(process.platform === 'darwin'
      ? { launchOptions: { channel: 'chromium', args: ['--enable-gpu', '--use-angle=metal'] } }
      : preinstalled
        ? { launchOptions: { executablePath: preinstalled, ...linuxWebGL } }
        : {}),
  },
  webServer: {
    command: useDevServer
      ? `pnpm exec vite --host 127.0.0.1 --port ${port} --strictPort`
      : `VITE_NQ_DEV_TOOLS=1 pnpm build && pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    env: useDevServer ? undefined : { VITE_E2E: '1' },
    port,
    // 通常は検査ごとに本番previewを作り直す。手元で既に最新版を起動済みの場合だけ明示的に再利用する。
    reuseExistingServer: process.env.E2E_REUSE_SERVER === '1',
    // Full content validation, typechecking, and the production bundle can take
    // more than two minutes on a cold start as the content set grows.
    timeout: 240_000,
  },
});
