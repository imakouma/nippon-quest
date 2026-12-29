import { linuxWebGL } from './linuxWebGL';
import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const preinstalled = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((path) => existsSync(path));
const port = Number(process.env.E2E_PORT ?? 4175);
process.env.E2E_PRODUCTION_BUILD = '1';

export default defineConfig({
  testDir: '.',
  testIgnore: [
    'playground-list.spec.ts',
    'save-check-timeout.spec.ts',
    'g1-onyomi-input.spec.ts',
    'kanji-writing.spec.ts',
    'sansu-g*-balance.spec.ts',
    'sansu-g*-visuals.spec.ts',
    'math-review-order.spec.ts',
    'nonmath-review-order.spec.ts',
    'nonmath-audit-repair.spec.ts',
    'sansu-g1-content-repair.spec.ts',
    'sansu-g1-domains.spec.ts',
    'sansu-g*-curriculum.spec.ts',
    'sansu-g*-review.spec.ts',
    'random-calculation.spec.ts',
    'questions.spec.ts',
    'question-viewport.spec.ts',
    'question-speech.spec.ts',
    'question-mobile.spec.ts',
    'game-mobile.spec.ts',
    'battle-question-audit.spec.ts',
  ],
  timeout: 30_000,
  // CI のソフトウェア描画では初回の3Dフレームが既定の5秒を超える。テスト全体の制限は維持する。
  ...(linuxWebGL.headless === false ? { expect: { timeout: 15_000 } } : {}),
  workers: 1,
  reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://127.0.0.1:${port}`,
    viewport: { width: 960, height: 540 },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(preinstalled ? { launchOptions: { executablePath: preinstalled, ...linuxWebGL } } : {}),
  },
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    port,
    reuseExistingServer: process.env.E2E_REUSE_SERVER === '1',
    timeout: 30_000,
  },
});
