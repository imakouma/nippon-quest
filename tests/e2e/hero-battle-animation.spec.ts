import { expect, test } from '@playwright/test';
import type Phaser from 'phaser';
import type { BattleEvent, BattleState } from '../../src/core/battle/types';
import { trainer } from '../../src/rendering/orchardBattle/direction';
import type { HeroBattlePose } from '../../src/rendering/characters';

type Battle = Phaser.Scene & {
  heroSprite: Phaser.GameObjects.Image;
  state: BattleState;
  animate(event: BattleEvent): Promise<void>;
  victoryPose(): Promise<void>;
};

for (const viewport of [
  { width: 960, height: 540 },
  { width: 844, height: 390 },
]) {
  test(`主人公の待機・攻撃・勝利・被弾・KOを3Dで再生する ${viewport.width}`, async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=5');
    await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 90000 });
    const canvas = page.locator('.nq-orchard-field canvas').first();
    await expect(canvas).toBeVisible();
    // Record the actual draw calls at the trainer's world position. A change
    // to the Phaser anchor alone cannot satisfy the mesh checks below.
    const read = await canvas.evaluateHandle((node, position) => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      const anchor = battle.heroSprite;
      const gl = (node as HTMLCanvasElement).getContext('webgl2')!;
      const pose = () => (anchor.getData('heroBattlePose') as HeroBattlePose).state;
      const states = [pose()];
      anchor.on('changedata-heroBattlePose', () => states.push(pose()));
      // A single rigged VAO now covers the whole animation. Check the
      // actual shoulder and waist rotations submitted for each drawn pose.
      const frames: Record<string, { armUp: number; waistForward: number }> = {};
      const uniform = gl.uniform3fv.bind(gl);
      const draw = gl.drawElements.bind(gl);
      let drawingHero = false;
      gl.uniform3fv = (loc, value, offset?, length?) => {
        uniform(loc, value, offset, length);
        if (Array.isArray(value) || value instanceof Float32Array) {
          if (value[0] === position[0] && value[2] === position[2]) drawingHero = true;
        }
      };
      gl.drawElements = (mode, count, type, offset) => {
        draw(mode, count, type, offset);
        if (drawingHero && count > 0) {
          const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
          const bone = (index: number) =>
            gl.getUniform(program, gl.getUniformLocation(program, 'bones[' + index + ']')!) as Float32Array;
          frames[pose()] = { armUp: -bone(3)[5]!, waistForward: -bone(1)[9]! };
        }
        drawingHero = false;
      };
      return () => {
        const bounds = anchor.getBounds();
        return {
          states,
          frames,
          state: pose(),
          animated: 'anims' in anchor,
          inside:
            bounds.left >= 0 &&
            bounds.top >= 0 &&
            bounds.right <= battle.scale.width &&
            bounds.bottom <= battle.scale.height,
        };
      };
    }, trainer);
    const sample = () => read.evaluate((f) => f());
    await expect.poll(async () => (await sample()).frames.idle?.armUp).toBeLessThan(-0.95);
    expect(await sample()).toMatchObject({ state: 'idle', animated: false, inside: true });
    await page.screenshot({ path: testInfo.outputPath('hero-idle.png') });
    await page.evaluate(async () => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      await battle.animate({
        t: 'act',
        actionId: 'turn:1:action:0',
        side: 'ally',
        actorId: battle.state.ally.hero.id,
        targetIds: [battle.state.enemy.id],
        command: 'attack',
      });
    });
    await expect.poll(async () => (await sample()).state).toBe('idle');
    await page.evaluate(() => (window.__nq.scene.getScene('Battle') as Battle).victoryPose());
    await expect.poll(async () => (await sample()).frames.victory?.armUp).toBeGreaterThan(0.4);
    await page.screenshot({ path: testInfo.outputPath('hero-victory.png') });
    await page.evaluate(async () => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      const targetId = battle.state.ally.hero.id;
      await battle.animate({
        t: 'damage',
        actionId: 'turn:1:action:1',
        side: 'ally',
        targetId,
        amount: 1,
        critical: false,
        elementMult: 1,
        weakness: false,
        scoreBand: null,
        comboMult: 1,
      });
      await battle.animate({ t: 'ko', actionId: 'turn:1:action:1', side: 'ally', targetId });
    });
    await expect.poll(async () => (await sample()).frames.knockout?.waistForward).toBeGreaterThan(0.5);
    expect((await sample()).states).toEqual([
      'idle',
      'attack',
      'idle',
      'victory',
      'hurt',
      'idle',
      'knockout',
    ]);
    await page.screenshot({ path: testInfo.outputPath('hero-knockout.png') });
    await read.dispose();
    expect(errors).toEqual([]);
  });
}
