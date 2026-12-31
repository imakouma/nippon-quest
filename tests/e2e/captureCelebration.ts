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

/** 本物の投球・揺れ待ちを実行し、旧Phaser画像なしで順序どおり完了したかを記録する。 */
export async function trackMusubiThrow(page: Page) {
  return page.evaluateHandle(() => {
    const battle = window.__nq.scene.getScene('Battle');
    const { fx } = battle as unknown as {
      fx: {
        throwMusubiDama(): Promise<void>;
        resolveMusubiDama(shakes: number, wobble: () => void): Promise<void>;
      };
    };
    const launch = fx.throwMusubiDama;
    const resolve = fx.resolveMusubiDama;
    const steps: string[] = [];
    fx.throwMusubiDama = async () => {
      fx.throwMusubiDama = launch;
      await launch.call(fx);
      steps.push('thrown');
    };
    fx.resolveMusubiDama = async (shakes, wobble) => {
      fx.resolveMusubiDama = resolve;
      await resolve.call(fx, shakes, wobble);
      steps.push('resolved');
    };
    return () => ({
      steps,
      oldItems: battle.textures.getTextureKeys().filter((key) => key.startsWith('bt.item.')),
    });
  });
}
