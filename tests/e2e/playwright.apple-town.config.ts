import { defineConfig, devices } from '@playwright/test';
import base from '../../playwright.config';
const chrome = {
  channel: 'chromium',
  launchOptions: { args: ['--enable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
};
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: 'apple-town-3d.spec.ts',
  testIgnore: [],
  projects: [
    { name: 'desktop', use: chrome },
    { name: 'android', use: { ...devices['Pixel 5 landscape'], ...chrome } },
    { name: 'iphone', use: { ...devices['iPhone 13 landscape'], browserName: 'webkit' } },
  ],
});
