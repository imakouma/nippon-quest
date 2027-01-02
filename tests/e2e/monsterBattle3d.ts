import { expect, type Locator, type Page } from '@playwright/test';
import type Phaser from 'phaser';
import type { BattleEvent, BattleState } from '../../src/core/battle/types';
import type { ContentIndex } from '../../src/core/content/loader';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import { bone } from '../../src/rendering/orchardBattle/creaturePose';
import { far } from '../../src/rendering/orchardBattle/direction';
import { skillDesign, skillSculpt } from '../../src/rendering/orchardBattle/skillEffects';

type Battle = Phaser.Scene & {
  enemySprite: Phaser.GameObjects.Image;
  state: BattleState;
  content: ContentIndex;
  askSkill(): Promise<{ score: number; timeMs: number; attempts: number }>;
  animate(event: BattleEvent): Promise<void>;
};

export const battleViewports = [
  { name: 'desktop', width: 960, height: 540 },
  { name: 'landscape-mobile', width: 640, height: 360 },
] as const;

type Options = {
  seed?: string;
  maxSize?: number;
  idleOnly?: boolean;
  skill?: 'first' | 'last' | 'sk-tashizan-giri' | false;
  idleScreenshot?: string;
  normalScreenshot?: string;
  commandScreenshot?: string;
  skillScreenshot?: string;
};

// Identify the enemy by its position and index count, then follow that same vertex array
// during actual draws. Both the shadow pass and the colour pass use the same geometry.
function observeMesh(canvas: Locator, indices: number) {
  return canvas.evaluateHandle(
    (node, { home, indices, spineY }) => {
      const gl = (node as HTMLCanvasElement).getContext('webgl2')!;
      const bind = gl.bindVertexArray.bind(gl);
      const uniform = gl.uniform3fv.bind(gl);
      const matrix = gl.uniformMatrix4fv.bind(gl);
      const draw = gl.drawElements.bind(gl);
      const clear = gl.clear.bind(gl);
      let current: WebGLVertexArrayObject | null = null;
      let enemy: WebGLVertexArrayObject | null = null;
      let origin: Float32List | undefined;
      let scale: Float32List | undefined;
      let torsoY: number | undefined;
      const idle = new Set<number>();
      const effects = new Set<number>();
      let advance = 0;
      let missing = 0;
      gl.bindVertexArray = (vao) => {
        bind(vao);
        current = vao;
        origin = scale = undefined;
        torsoY = undefined;
      };
      gl.uniform3fv = (loc, value, offset?, length?) => {
        uniform(loc, value, offset, length);
        if (Array.isArray(value) || value instanceof Float32Array) {
          if (!origin) origin = value;
          else scale = value;
        }
      };
      // The rig now breathes by lifting the spine, with a constant whole-body scale.
      // Snapshot the Y translation from this draw's column-major joint palette.
      gl.uniformMatrix4fv = (loc, transpose, value, offset = 0, length = 0) => {
        matrix(loc, transpose, value, offset, length);
        if (value instanceof Float32Array || Array.isArray(value)) torsoY = value[offset + spineY];
      };
      gl.clear = (mask) => {
        clear(mask);
        if (enemy) missing++;
      };
      gl.drawElements = (mode, count, type, offset) => {
        draw(mode, count, type, offset);
        if (!origin || !scale) return;
        const homePose = origin[0] === home[0] && origin[2] === home[2];
        if (!enemy && homePose && count === indices) enemy = current;
        if (enemy && current === enemy) {
          missing = 0;
          if (homePose && torsoY !== undefined && Number.isFinite(torsoY)) idle.add(torsoY);
          else idle.clear();
          advance = Math.max(advance, home[0] - origin[0]!, origin[2]! - home[2]);
        } else if (scale[0]! > 0 && scale[0]! < 0.5) {
          effects.add(count);
        }
      };
      return (reset: boolean) => {
        if (reset) {
          idle.clear();
          effects.clear();
          advance = 0;
        }
        return { idle: idle.size, advance, effects: [...effects], missing };
      };
    },
    { home: far, indices, spineY: 16 * bone.spine + 13 },
  );
}

async function verifyAnchor(page: Page, id: string, maxSize?: number) {
  const initial = await page.evaluate(() => {
    const battle = window.__nq.scene.getScene('Battle') as Battle;
    const anchor = battle.enemySprite;
    const canvas = anchor.texture.getSourceImage() as HTMLCanvasElement;
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    return {
      id: battle.state.enemy.refId,
      key: anchor.texture.key,
      animated: 'anims' in anchor,
      transparent: pixels.data.every((v) => v === 0),
      width: anchor.displayWidth,
      height: anchor.displayHeight,
      bodyHeight: anchor.getData('visibleBodyBounds').height * anchor.scaleY,
      targetBodyHeight: anchor.getData('targetBodyHeight') as number,
    };
  });
  expect(initial).toMatchObject({ id, key: 'mon.battle.pose', animated: false, transparent: true });
  expect(initial.width).toBeGreaterThan(0);
  expect(initial.height).toBeGreaterThan(0);
  expect(initial.bodyHeight).toBeCloseTo(initial.targetBodyHeight, 3);
  if (maxSize) expect(Math.max(initial.width, initial.height)).toBeLessThanOrEqual(maxSize);
}

async function normalAttack(page: Page, seed?: string) {
  if (!seed) {
    await page.evaluate(async () => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      await battle.animate({
        t: 'act',
        actionId: 'turn:1:action:0',
        side: 'enemy',
        actorId: battle.state.enemy.id,
        targetIds: [battle.state.ally.hero.id],
        command: 'attack',
      });
    });
    return;
  }
  // Exercise the actual command, turn resolution and enemy response without the question UI.
  await page.evaluate((seed) => {
    const battle = window.__nq.scene.getScene('Battle') as Battle;
    battle.askSkill = async () => ({ score: 0.6, timeMs: 1000, attempts: 1 });
    battle.state.ally.hero.hp = 1000;
    battle.state.seed = seed;
    battle.state.rngState = undefined;
    battle.state.enemy.skills = [];
  }, seed);
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  await page.locator('[data-skill]:not(.nq-opt-off)').first().click();
}

async function enemySkill(page: Page, choice: Options['skill']) {
  const skill = await page.evaluate(async (choice) => {
    const battle = window.__nq.scene.getScene('Battle') as Battle;
    const skills = battle.content.monsters.get(battle.state.enemy.refId)!.skills;
    const skillId =
      choice === 'last'
        ? skills.at(-1)!
        : choice === 'first'
          ? skills[0]!
          : choice ||
            (skills.find((id) => battle.content.skills.get(id)?.effect === 'damage') ?? 'sk-hinoko');
    // Keep this separate from the damage of the UI-driven turn.
    await battle.animate({
      t: 'act',
      actionId: 'turn:2:action:0',
      side: 'enemy',
      actorId: battle.state.enemy.id,
      targetIds: [battle.state.ally.hero.id],
      command: 'skill',
      skillId,
    });
    return battle.content.skills.get(skillId)!;
  }, choice);
  expect(skill).toBeDefined();
  return skillSculpt(skillDesign(skill)).indices.length;
}

export async function verifyMonsterBattle(page: Page, id: string, options: Options) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (req) => {
    if (/\/assets\/sprites\/|\/sprites\/animations\//.test(req.url())) errors.push(req.url());
  });
  await page.bringToFront();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?debug=battle&enemy=' + id + '&lv=5');
  await expect(page.locator('[role="meter"]').first()).toBeVisible({ timeout: 180_000 });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  const canvas = page.locator(`.nq-orchard-field[data-enemy="${id}"] > canvas`);
  await expect(canvas).toBeInViewport();
  await verifyAnchor(page, id, options.maxSize);
  const model = battleModel(id);
  expect(model?.indices.length).toBeGreaterThan(0);
  const read = await observeMesh(canvas, model!.indices.length);
  const sample = (reset = false) => read.evaluate((f, r) => f(r), reset);
  const expectIdle = () =>
    expect.poll(async () => (await sample()).idle, { timeout: 30_000 }).toBeGreaterThan(2);
  await expectIdle();
  if (options.idleScreenshot) await page.screenshot({ path: options.idleScreenshot });
  if (!options.idleOnly) {
    await page.locator('.nq-box').click();
    const command = page.locator('.nq-cmd[data-cmd="skill"]');
    await expect(command).toBeVisible({ timeout: 30_000 });
    if (options.commandScreenshot) await page.screenshot({ path: options.commandScreenshot });
    await sample(true);
    await normalAttack(page, options.seed);
    await expect.poll(async () => (await sample()).advance, { timeout: 30_000 }).toBeGreaterThan(2);
    await expectIdle();
    await expect(command).toBeVisible({ timeout: 30_000 });
    if (options.normalScreenshot) await page.screenshot({ path: options.normalScreenshot });
    if (options.skill !== false) {
      await sample(true);
      const skillIndices = await enemySkill(page, options.skill);
      const attack = await sample();
      expect(attack.advance).toBeGreaterThan(0.2);
      expect(attack.advance).toBeLessThan(2);
      expect(attack.effects).toContain(skillIndices);
      await expectIdle();
      if (options.skillScreenshot) await page.screenshot({ path: options.skillScreenshot });
    }
    const alpha = await page.evaluate(async () => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      await battle.animate({
        t: 'ko',
        actionId: 'turn:2:action:0',
        side: 'enemy',
        targetId: battle.state.enemy.id,
      });
      return battle.enemySprite.alpha;
    });
    expect(alpha).toBe(0);
    await expect.poll(async () => (await sample()).missing, { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
  }
  await read.dispose();
  expect(errors).toEqual([]);
}
