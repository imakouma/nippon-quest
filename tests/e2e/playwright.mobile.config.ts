import { linuxWebGL } from './linuxWebGL';
import { defineConfig, devices } from '@playwright/test';
import base from '../../playwright.config';

export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: [
    'question-mobile.spec.ts',
    'game-mobile.spec.ts',
    'haru-equipment.spec.ts',
    'character-list.spec.ts',
    'apple-town-interiors.spec.ts',
    'aomori-dungeon-3d.spec.ts',
    'iwate-landmarks.spec.ts',
    'miyagi-landmarks.spec.ts',
    'akita-landmarks.spec.ts',
    'landmark-background-overlap.spec.ts',
    'tohoku-field-landmarks.spec.ts',
    'abacus-trial.mobile.ts',
    'learning-entry.mobile.ts',
  ],
  testIgnore: [],
  timeout: 60_000,
  expect: { timeout: 30_000 },
  use: { ...base.use, launchOptions: {} },
  projects: [
    { name: 'iphone-webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
    {
      name: 'android-chromium',
      use: {
        ...devices['Pixel 5'],
        browserName: 'chromium',
        // On macOS, the default headless shell can fail to create WebGL 2.
        ...(process.platform === 'darwin'
          ? { channel: 'chromium', launchOptions: { args: ['--enable-gpu', '--use-angle=metal'] } }
          : { launchOptions: linuxWebGL }),
      },
    },
  ],
});
