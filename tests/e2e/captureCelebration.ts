import type { Page } from '@playwright/test';

/** Hold the final registration banner while the test inspects its animated contents. */
export async function holdCaptureCelebration(page: Page): Promise<() => Promise<void>> {
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Battle') as unknown as {
      hudFlow: { wait(ms: number): Promise<void> };
    };
    const flow = scene.hudFlow;
    const wait = flow.wait.bind(flow);
    let release: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    flow.wait = (ms) => (ms === 5500 ? held : wait(ms));
    (window as Window & { releaseCaptureCelebration?: () => void }).releaseCaptureCelebration = () => {
      flow.wait = wait;
      release();
    };
  });
  return () =>
    page.evaluate(() => {
      const state = window as Window & { releaseCaptureCelebration?: () => void };
      state.releaseCaptureCelebration?.();
      delete state.releaseCaptureCelebration;
    });
}
