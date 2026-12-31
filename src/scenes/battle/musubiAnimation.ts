import type Phaser from 'phaser';

/** 揺れごとの効果音の間隔と、結果を出すまでの間を保つ。 */
export async function playMusubiResult(
  scene: Phaser.Scene,
  shakes: number,
  onWobble: () => void,
): Promise<void> {
  const wait = (ms: number) => new Promise<void>((resolve) => scene.time.delayedCall(ms, resolve));
  for (let i = 0; i < shakes; i++) {
    await wait(350);
    onWobble();
    await wait(440);
  }
  await wait(350 + 220);
}
